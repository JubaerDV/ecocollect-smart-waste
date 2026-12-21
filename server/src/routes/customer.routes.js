import { Router } from "express";
import { z } from "zod";
import { verifyToken, requireRole } from "../middleware/auth.js";
import { Category, Area, CollectionRequest, Payment } from "../models/index.js";
import { parse, getPaging, paged, escapeRegex, notFound, badRequest, conflict } from "../utils/http.js";
import { TIME_SLOTS, MAX_WEIGHT_KG, BEFORE_COLLECTION } from "../utils/constants.js";
import { calcEstimatedFee, generateRequestNo } from "../utils/fee.js";
import { notify, notifyAdmins } from "../utils/notify.js";

const router = Router();
router.use(verifyToken, requireRole("customer"));

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
const imageUrl = z.union([z.string().url("Invalid image url"), z.literal("")]).optional();

const createSchema = z.object({
  items: z
    .array(
      z.object({
        categoryId: objectId,
        estimatedWeight: z.coerce.number().positive("Weight must be greater than 0").max(MAX_WEIGHT_KG, `Max ${MAX_WEIGHT_KG} kg`),
        description: z.string().trim().max(300).optional().default(""),
        wasteImage: imageUrl,
      })
    )
    .min(1, "Select at least one waste category")
    .max(10),
  pickup: z.object({
    address: z.string().trim().min(5, "Address is too short").max(250),
    areaId: objectId,
    preferredDate: z.coerce.date(),
    timeSlot: z.enum(TIME_SLOTS, { message: "Select a valid time slot" }),
    instructions: z.string().trim().max(500).optional().default(""),
  }),
});

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

/* ---------------------------- Dashboard stats ---------------------------- */
router.get("/stats", async (req, res) => {
  const me = req.user._id;
  const [agg] = await CollectionRequest.aggregate([
    { $match: { "customer.id": me } },
    {
      $facet: {
        byStatus: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
        waste: [
          { $unwind: "$items" },
          { $group: { _id: null, collected: { $sum: { $ifNull: ["$items.actualWeight", 0] } }, recycled: { $sum: { $ifNull: ["$items.recyclableWeight", 0] } } } },
        ],
        recent: [
          { $sort: { createdAt: -1 } },
          { $limit: 5 },
          { $project: { requestNo: 1, status: 1, paymentStatus: 1, estimatedFee: 1, finalFee: 1, createdAt: 1, "pickup.preferredDate": 1, items: { name: 1 } } },
        ],
      },
    },
  ]);
  const [paid] = await Payment.aggregate([
    { $match: { customer: me, status: "PAID" } },
    { $group: { _id: null, total: { $sum: "$amount" } } },
  ]);
  const count = (s) => agg.byStatus.find((x) => x._id === s)?.count || 0;
  const total = agg.byStatus.reduce((s, x) => s + x.count, 0);
  res.json({
    totalRequests: total,
    pendingRequests: count("REQUESTED") + count("APPROVED"),
    scheduledPickups: count("SCHEDULED"),
    completedCollections: count("COMPLETED"),
    totalWasteCollected: agg.waste[0]?.collected || 0,
    totalRecycled: agg.waste[0]?.recycled || 0,
    totalAmountPaid: paid?.total || 0,
    statusOverview: agg.byStatus.map((x) => ({ status: x._id, count: x.count })),
    recent: agg.recent,
  });
});

/* ---------------------------- Create request ---------------------------- */
router.post("/requests", async (req, res) => {
  const data = parse(createSchema, req.body);

  if (data.pickup.preferredDate < startOfToday()) throw badRequest("Preferred pickup date cannot be in the past");

  const ids = data.items.map((i) => i.categoryId);
  if (new Set(ids).size !== ids.length) throw badRequest("Each waste category can be selected only once");

  // only ACTIVE categories, with CURRENT admin price
  const categories = await Category.find({ _id: { $in: ids }, isActive: true }).lean();
  if (categories.length !== ids.length) throw badRequest("One or more selected categories are not available anymore");

  const area = await Area.findOne({ _id: data.pickup.areaId, isActive: true }).lean();
  if (!area) throw badRequest("We do not serve the selected area right now");

  const items = data.items.map((i) => {
    const cat = categories.find((c) => String(c._id) === i.categoryId);
    return {
      category: cat._id,
      name: cat.name,
      image: cat.image,
      unitPrice: cat.pricePerKg, // price is saved — later price changes won't affect this request
      estimatedWeight: i.estimatedWeight,
      description: i.description,
      wasteImage: i.wasteImage || "",
    };
  });

  const doc = {
    customer: { id: req.user._id, name: req.user.name, email: req.user.email, phone: req.user.phone, image: req.user.image },
    items,
    pickup: {
      address: data.pickup.address,
      area: area._id,
      areaName: area.name,
      city: area.city,
      preferredDate: data.pickup.preferredDate,
      timeSlot: data.pickup.timeSlot,
      instructions: data.pickup.instructions,
    },
    estimatedFee: calcEstimatedFee(items),
    status: "REQUESTED",
    paymentStatus: "UNPAID",
    timeline: [{ status: "REQUESTED", note: "Collection request submitted", by: req.user.name }],
  };

  // unique request number (retry on the very rare collision)
  let created;
  for (let i = 0; i < 5 && !created; i++) {
    try {
      created = await CollectionRequest.create({ ...doc, requestNo: generateRequestNo() });
    } catch (err) {
      if (err.code !== 11000) throw err;
    }
  }
  if (!created) throw conflict("Could not generate a request number, please try again");

  await notifyAdmins({
    title: "New collection request",
    message: `${req.user.name} submitted ${created.requestNo} (${items.map((i) => i.name).join(", ")})`,
    type: "request",
    link: `/admin/requests/${created._id}`,
  });
  await notify(req.user._id, {
    title: "Request submitted",
    message: `Your request ${created.requestNo} was submitted and is waiting for approval.`,
    type: "request",
    link: `/dashboard/requests/${created._id}`,
  });

  res.status(201).json({ message: "Collection request submitted successfully", request: created });
});

/* ------------------------------ My requests ------------------------------ */
router.get("/requests", async (req, res) => {
  const paging = getPaging(req.query, 10);
  const filter = { "customer.id": req.user._id };
  if (req.query.search) filter.requestNo = { $regex: escapeRegex(req.query.search.trim()), $options: "i" };
  if (req.query.status && req.query.status !== "ALL") filter.status = req.query.status;
  const sort = { createdAt: req.query.sort === "oldest" ? 1 : -1 };

  const [items, total] = await Promise.all([
    CollectionRequest.find(filter).sort(sort).skip(paging.skip).limit(paging.limit).select("-timeline").lean(),
    CollectionRequest.countDocuments(filter),
  ]);
  res.json(paged(items, total, paging));
});

router.get("/requests/:id", async (req, res) => {
  const request = await CollectionRequest.findOne({ _id: req.params.id, "customer.id": req.user._id }).lean();
  if (!request) throw notFound("Request not found"); // also blocks access to other customers' requests
  const payments = await Payment.find({ request: request._id }).sort({ createdAt: -1 }).select("-gateway").lean();
  res.json({ request, payments });
});

router.patch("/requests/:id/cancel", async (req, res) => {
  const reason = String(req.body?.reason || "").trim().slice(0, 300) || "Cancelled by customer";
  const updated = await CollectionRequest.findOneAndUpdate(
    { _id: req.params.id, "customer.id": req.user._id, status: { $in: BEFORE_COLLECTION } },
    {
      $set: { status: "CANCELLED", cancelReason: reason, cancelledBy: "customer" },
      $push: { timeline: { status: "CANCELLED", note: reason, by: req.user.name } },
    },
    { returnDocument: "after" }
  );
  if (!updated) throw badRequest("This request can no longer be cancelled (collection has already started or it does not exist)");

  if (updated.operator?.id) {
    await notify(updated.operator.id, { title: "Request cancelled", message: `${updated.requestNo} was cancelled by the customer.`, type: "cancel", link: `/operator/requests/${updated._id}` });
  }
  await notifyAdmins({ title: "Request cancelled", message: `${updated.requestNo} was cancelled by the customer.`, type: "cancel", link: `/admin/requests/${updated._id}` });
  res.json({ message: "Request cancelled", request: updated });
});

/* --------------------------- Payment history --------------------------- */
router.get("/payments", async (req, res) => {
  const paging = getPaging(req.query, 10);
  const filter = { customer: req.user._id };
  if (req.query.status && req.query.status !== "ALL") filter.status = req.query.status;
  if (req.query.search) filter.requestNo = { $regex: escapeRegex(req.query.search.trim()), $options: "i" };
  const [items, total] = await Promise.all([
    Payment.find(filter).sort({ createdAt: -1 }).skip(paging.skip).limit(paging.limit).select("-gateway").lean(),
    Payment.countDocuments(filter),
  ]);
  res.json(paged(items, total, paging));
});

router.get("/payments/:id", async (req, res) => {
  const payment = await Payment.findOne({ _id: req.params.id, customer: req.user._id }).lean();
  if (!payment) throw notFound("Payment not found");
  const request = await CollectionRequest.findById(payment.request).select("requestNo items.name items.actualWeight items.unitPrice items.subtotal finalFee status").lean();
  res.json({ payment, request });
});

export default router;
