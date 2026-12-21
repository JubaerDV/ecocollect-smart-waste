import { Router } from "express";
import { z } from "zod";
import mongoose from "mongoose";
import { verifyToken, requireRole } from "../middleware/auth.js";
import { User, AuthSession, AuthAccount, Category, Area, RecyclingCenter, CollectionRequest, Payment } from "../models/index.js";
import { parse, getPaging, paged, escapeRegex, notFound, badRequest, conflict } from "../utils/http.js";
import { BEFORE_COLLECTION } from "../utils/constants.js";
import { createAccount } from "../lib/authAccounts.js";
import { notify } from "../utils/notify.js";
import { getAdminStats } from "../utils/adminStats.js";

const router = Router();
router.use(verifyToken, requireRole("admin"));

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Invalid id");
const bdPhone = z.string().trim().regex(/^(?:\+?88)?01[3-9]\d{8}$/, "Enter a valid Bangladeshi phone number");
const slugify = (s) => s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

/** shared list helper: search + active/inactive filter + sort + pagination */
async function list(Model, req, searchFields, defaultSort = { createdAt: -1 }) {
  const paging = getPaging(req.query, 10);
  const filter = {};
  if (req.query.search) {
    const rx = { $regex: escapeRegex(req.query.search.trim()), $options: "i" };
    filter.$or = searchFields.map((f) => ({ [f]: rx }));
  }
  if (req.query.status === "active") filter.isActive = true;
  if (req.query.status === "inactive") filter.isActive = false;
  const sorts = { newest: { createdAt: -1 }, oldest: { createdAt: 1 }, name: { name: 1 }, price: { pricePerKg: -1 } };
  const [items, total] = await Promise.all([
    Model.find(filter).sort(sorts[req.query.sort] || defaultSort).skip(paging.skip).limit(paging.limit).lean(),
    Model.countDocuments(filter),
  ]);
  return paged(items, total, paging);
}

/* ================================ STATS ================================ */
router.get("/stats", async (req, res) => {
  res.json(await getAdminStats());
});

/* ============================== CATEGORIES ============================== */
const categorySchema = z.object({
  name: z.string().trim().min(2, "Name is too short").max(60),
  description: z.string().trim().min(10, "Description must be at least 10 characters").max(600),
  image: z.string().url("Category image is required"),
  pricePerKg: z.coerce.number().min(0, "Price cannot be negative").max(100000),
  examples: z.array(z.string().trim().min(1).max(60)).max(20).optional().default([]),
  isActive: z.coerce.boolean().optional().default(true),
});

router.get("/categories", async (req, res) => res.json(await list(Category, req, ["name", "description"], { name: 1 })));

router.get("/categories/:id", async (req, res) => {
  const cat = await Category.findById(req.params.id).lean();
  if (!cat) throw notFound("Category not found");
  const usage = await CollectionRequest.countDocuments({ "items.category": cat._id });
  res.json({ ...cat, usage });
});

router.post("/categories", async (req, res) => {
  const data = parse(categorySchema, req.body);
  const cat = await Category.create({ ...data, slug: slugify(data.name) });
  res.status(201).json({ message: "Category created", category: cat });
});

router.put("/categories/:id", async (req, res) => {
  const data = parse(categorySchema, req.body);
  // NOTE: existing requests keep their own saved name + unit price (snapshot)
  const cat = await Category.findByIdAndUpdate(req.params.id, { ...data, slug: slugify(data.name) }, { returnDocument: "after", runValidators: true });
  if (!cat) throw notFound("Category not found");
  res.json({ message: "Category updated", category: cat });
});

router.patch("/categories/:id/status", async (req, res) => {
  const { isActive } = parse(z.object({ isActive: z.boolean() }), req.body);
  const cat = await Category.findByIdAndUpdate(req.params.id, { isActive }, { returnDocument: "after" });
  if (!cat) throw notFound("Category not found");
  res.json({ message: `Category ${isActive ? "activated" : "deactivated"}`, category: cat });
});

router.delete("/categories/:id", async (req, res) => {
  const used = await CollectionRequest.exists({ "items.category": req.params.id });
  if (used) throw conflict("This category is used in collection records. Deactivate it instead of deleting.");
  const cat = await Category.findByIdAndDelete(req.params.id);
  if (!cat) throw notFound("Category not found");
  await RecyclingCenter.updateMany({}, { $pull: { acceptedCategories: cat._id } });
  res.json({ message: "Category deleted" });
});

/* ================================ AREAS ================================ */
const areaSchema = z.object({
  name: z.string().trim().min(2, "Area name is too short").max(80),
  city: z.string().trim().min(2, "City / district is required").max(80),
  description: z.string().trim().max(300).optional().default(""),
  isActive: z.coerce.boolean().optional().default(true),
});

router.get("/areas", async (req, res) => {
  const result = await list(Area, req, ["name", "city"], { city: 1, name: 1 });
  // attach how many requests came from each area
  const counts = await CollectionRequest.aggregate([
    { $match: { "pickup.area": { $in: result.items.map((a) => a._id) } } },
    { $group: { _id: "$pickup.area", n: { $sum: 1 } } },
  ]);
  result.items = result.items.map((a) => ({ ...a, requests: counts.find((c) => String(c._id) === String(a._id))?.n || 0 }));
  res.json(result);
});

router.post("/areas", async (req, res) => {
  const area = await Area.create(parse(areaSchema, req.body));
  res.status(201).json({ message: "Service area created", area });
});

router.put("/areas/:id", async (req, res) => {
  const area = await Area.findByIdAndUpdate(req.params.id, parse(areaSchema, req.body), { returnDocument: "after", runValidators: true });
  if (!area) throw notFound("Area not found");
  res.json({ message: "Service area updated", area });
});

router.patch("/areas/:id/status", async (req, res) => {
  const { isActive } = parse(z.object({ isActive: z.boolean() }), req.body);
  const area = await Area.findByIdAndUpdate(req.params.id, { isActive }, { returnDocument: "after" });
  if (!area) throw notFound("Area not found");
  res.json({ message: `Area ${isActive ? "activated" : "deactivated"}`, area });
});

router.delete("/areas/:id", async (req, res) => {
  if (await CollectionRequest.exists({ "pickup.area": req.params.id })) {
    throw conflict("This area has collection requests. Deactivate it instead of deleting.");
  }
  const area = await Area.findByIdAndDelete(req.params.id);
  if (!area) throw notFound("Area not found");
  res.json({ message: "Area deleted" });
});

/* =========================== RECYCLING CENTERS =========================== */
const centerSchema = z.object({
  name: z.string().trim().min(2).max(100),
  address: z.string().trim().min(5, "Address is too short").max(250),
  phone: z.union([bdPhone, z.literal("")]).optional().default(""),
  acceptedCategories: z.array(objectId).optional().default([]),
  isActive: z.coerce.boolean().optional().default(true),
});

router.get("/recycling-centers", async (req, res) => res.json(await list(RecyclingCenter, req, ["name", "address"], { name: 1 })));

router.post("/recycling-centers", async (req, res) => {
  const center = await RecyclingCenter.create(parse(centerSchema, req.body));
  res.status(201).json({ message: "Recycling center created", center });
});

router.put("/recycling-centers/:id", async (req, res) => {
  const center = await RecyclingCenter.findByIdAndUpdate(req.params.id, parse(centerSchema, req.body), { returnDocument: "after", runValidators: true });
  if (!center) throw notFound("Recycling center not found");
  res.json({ message: "Recycling center updated", center });
});

router.patch("/recycling-centers/:id/status", async (req, res) => {
  const { isActive } = parse(z.object({ isActive: z.boolean() }), req.body);
  const center = await RecyclingCenter.findByIdAndUpdate(req.params.id, { isActive }, { returnDocument: "after" });
  if (!center) throw notFound("Recycling center not found");
  res.json({ message: `Recycling center ${isActive ? "activated" : "deactivated"}`, center });
});

router.delete("/recycling-centers/:id", async (req, res) => {
  if (await CollectionRequest.exists({ "items.recyclingCenter": req.params.id })) {
    throw conflict("This center has recycling records. Deactivate it instead of deleting.");
  }
  const c = await RecyclingCenter.findByIdAndDelete(req.params.id);
  if (!c) throw notFound("Recycling center not found");
  res.json({ message: "Recycling center deleted" });
});

/* =============================== OPERATORS =============================== */
const operatorCreateSchema = z.object({
  name: z.string().trim().min(3, "Full name is too short").max(80),
  email: z.string().trim().toLowerCase().email("Enter a valid email"),
  phone: bdPhone,
  password: z
    .string()
    .min(8, "Temporary password must be at least 8 characters")
    .max(64)
    .regex(/[A-Za-z]/, "Password needs a letter")
    .regex(/\d/, "Password needs a number"),
});

const operatorStatsStages = [
  {
    $lookup: {
      from: "collectionrequests",
      let: { uid: "$_id" },
      pipeline: [
        { $match: { $expr: { $eq: ["$operator.id", "$$uid"] } } },
        { $project: { status: 1, items: { actualWeight: 1 } } },
      ],
      as: "reqs",
    },
  },
  {
    $addFields: {
      stats: {
        assigned: { $size: "$reqs" },
        active: { $size: { $filter: { input: "$reqs", cond: { $in: ["$$this.status", ["APPROVED", "SCHEDULED", "COLLECTED", "AWAITING_PAYMENT", "PAID"]] } } } },
        completed: { $size: { $filter: { input: "$reqs", cond: { $eq: ["$$this.status", "COMPLETED"] } } } },
        collectedKg: {
          $sum: { $map: { input: "$reqs", as: "r", in: { $sum: { $map: { input: "$$r.items", as: "i", in: { $ifNull: ["$$i.actualWeight", 0] } } } } } },
        },
      },
    },
  },
  { $project: { reqs: 0 } },
];

router.get("/operators", async (req, res) => {
  const paging = getPaging(req.query, 10);
  const match = { role: "operator" };
  if (req.query.search) {
    const rx = { $regex: escapeRegex(req.query.search.trim()), $options: "i" };
    match.$or = [{ name: rx }, { email: rx }, { phone: rx }];
  }
  if (req.query.status === "active") match.isActive = { $ne: false };
  if (req.query.status === "inactive") match.isActive = false;

  const [result] = await User.aggregate([
    { $match: match },
    {
      $facet: {
        items: [{ $sort: { createdAt: -1 } }, { $skip: paging.skip }, { $limit: paging.limit }, ...operatorStatsStages],
        total: [{ $count: "n" }],
      },
    },
  ]);
  res.json(paged(result.items, result.total[0]?.n || 0, paging));
});

// light list for "assign operator" dropdown
router.get("/operators/active", async (req, res) => {
  const ops = await User.aggregate([{ $match: { role: "operator", isActive: { $ne: false } } }, { $sort: { name: 1 } }, ...operatorStatsStages]);
  res.json(ops.map((o) => ({ _id: o._id, name: o.name, email: o.email, phone: o.phone, active: o.stats.active })));
});

router.get("/operators/:id", async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) throw notFound("Operator not found");
  const [op] = await User.aggregate([{ $match: { _id: new mongoose.Types.ObjectId(req.params.id), role: "operator" } }, ...operatorStatsStages]);
  if (!op) throw notFound("Operator not found");
  const requests = await CollectionRequest.find({ "operator.id": op._id })
    .sort({ createdAt: -1 })
    .limit(50)
    .select("requestNo status paymentStatus customer.name pickup.areaName pickup.preferredDate finalFee estimatedFee createdAt")
    .lean();
  res.json({ operator: op, requests });
});

router.post("/operators", async (req, res) => {
  const data = parse(operatorCreateSchema, req.body);
  if (await User.exists({ email: data.email })) throw conflict("A user with this email already exists");
  const id = await createAccount({ ...data, role: "operator" });
  const operator = await User.findById(id).lean();
  await notify(id, { title: "Welcome aboard!", message: "Your operator account was created by the admin. Please change your password after first login.", type: "info", link: "/operator/dashboard" });
  res.status(201).json({ message: "Operator account created", operator });
});

router.put("/operators/:id", async (req, res) => {
  const data = parse(
    z.object({ name: z.string().trim().min(3).max(80), phone: bdPhone, image: z.union([z.string().url(), z.literal("")]).optional() }),
    req.body
  );
  const set = { name: data.name, phone: data.phone, updatedAt: new Date() };
  if (data.image !== undefined) set.image = data.image || null;
  const op = await User.findOneAndUpdate({ _id: req.params.id, role: "operator" }, { $set: set }, { returnDocument: "after" }).lean();
  if (!op) throw notFound("Operator not found");
  res.json({ message: "Operator updated", operator: op });
});

router.patch("/operators/:id/status", async (req, res) => {
  const { isActive } = parse(z.object({ isActive: z.boolean() }), req.body);
  const op = await User.findOneAndUpdate({ _id: req.params.id, role: "operator" }, { $set: { isActive, updatedAt: new Date() } }, { returnDocument: "after" }).lean();
  if (!op) throw notFound("Operator not found");
  if (!isActive) await AuthSession.deleteMany({ userId: op._id }); // force logout
  res.json({ message: `Operator ${isActive ? "activated" : "deactivated"}`, operator: op });
});

router.delete("/operators/:id", async (req, res) => {
  const op = await User.findOne({ _id: req.params.id, role: "operator" }).lean();
  if (!op) throw notFound("Operator not found");
  if (await CollectionRequest.exists({ "operator.id": op._id })) {
    throw conflict("This operator has collection records. Deactivate the account instead of deleting.");
  }
  await Promise.all([User.deleteOne({ _id: op._id }), AuthAccount.deleteMany({ userId: op._id }), AuthSession.deleteMany({ userId: op._id })]);
  res.json({ message: "Operator deleted" });
});

/* =============================== CUSTOMERS =============================== */
router.get("/customers", async (req, res) => {
  const paging = getPaging(req.query, 10);
  const match = { role: "customer" };
  if (req.query.search) {
    const rx = { $regex: escapeRegex(req.query.search.trim()), $options: "i" };
    match.$or = [{ name: rx }, { email: rx }, { phone: rx }];
  }
  const [result] = await User.aggregate([
    { $match: match },
    {
      $facet: {
        items: [
          { $sort: { createdAt: -1 } },
          { $skip: paging.skip },
          { $limit: paging.limit },
          { $lookup: { from: "collectionrequests", localField: "_id", foreignField: "customer.id", as: "reqs" } },
          { $addFields: { requests: { $size: "$reqs" }, spent: { $sum: { $map: { input: { $filter: { input: "$reqs", cond: { $eq: ["$$this.paymentStatus", "PAID"] } } }, in: "$$this.finalFee" } } } } },
          { $project: { reqs: 0 } },
        ],
        total: [{ $count: "n" }],
      },
    },
  ]);
  res.json(paged(result.items, result.total[0]?.n || 0, paging));
});

/* ========================== COLLECTION REQUESTS ========================== */
router.get("/requests", async (req, res) => {
  const paging = getPaging(req.query, 10);
  const filter = {};
  if (req.query.search) {
    const rx = { $regex: escapeRegex(req.query.search.trim()), $options: "i" };
    filter.$or = [{ requestNo: rx }, { "customer.name": rx }, { "customer.email": rx }];
  }
  if (req.query.status && req.query.status !== "ALL") filter.status = req.query.status;
  if (req.query.paymentStatus && req.query.paymentStatus !== "ALL") filter.paymentStatus = req.query.paymentStatus;
  if (req.query.area && mongoose.isValidObjectId(req.query.area)) filter["pickup.area"] = req.query.area;
  if (req.query.from || req.query.to) {
    filter.createdAt = {};
    if (req.query.from) filter.createdAt.$gte = new Date(req.query.from);
    if (req.query.to) filter.createdAt.$lte = new Date(`${req.query.to}T23:59:59`);
  }
  const sorts = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    feeHigh: { estimatedFee: -1 },
    pickup: { "pickup.preferredDate": 1 },
  };
  const [items, total] = await Promise.all([
    CollectionRequest.find(filter).sort(sorts[req.query.sort] || sorts.newest).skip(paging.skip).limit(paging.limit).select("-timeline").lean(),
    CollectionRequest.countDocuments(filter),
  ]);
  res.json(paged(items, total, paging));
});

router.get("/requests/:id", async (req, res) => {
  const request = await CollectionRequest.findById(req.params.id).lean();
  if (!request) throw notFound("Request not found");
  const payments = await Payment.find({ request: request._id }).sort({ createdAt: -1 }).select("-gateway").lean();
  res.json({ request, payments });
});

async function loadActiveOperator(operatorId) {
  const op = await User.findOne({ _id: operatorId, role: "operator", isActive: { $ne: false } }).lean();
  if (!op) throw badRequest("Please select an active operator");
  return { id: op._id, name: op.name, email: op.email, phone: op.phone || "", image: op.image || "" };
}

// Approve + assign operator  (REQUESTED -> APPROVED)
router.patch("/requests/:id/approve", async (req, res) => {
  const { operatorId } = parse(z.object({ operatorId: objectId }), req.body);
  const operator = await loadActiveOperator(operatorId);
  const doc = await CollectionRequest.findOneAndUpdate(
    { _id: req.params.id, status: "REQUESTED" },
    {
      $set: { status: "APPROVED", operator, approvedAt: new Date() },
      $push: { timeline: { status: "APPROVED", note: `Approved and assigned to ${operator.name}`, by: req.user.name } },
    },
    { returnDocument: "after" }
  );
  if (!doc) throw badRequest("Only requests in REQUESTED status can be approved");

  await notify(doc.customer.id, { title: "Request approved", message: `${doc.requestNo} was approved. ${operator.name} will collect your waste.`, type: "approved", link: `/dashboard/requests/${doc._id}` });
  await notify(operator.id, { title: "New pickup assigned", message: `${doc.requestNo} in ${doc.pickup.areaName} was assigned to you.`, type: "assigned", link: `/operator/requests/${doc._id}` });
  res.json({ message: "Request approved and operator assigned", request: doc });
});

// Re-assign operator before collection starts (APPROVED / SCHEDULED)
router.patch("/requests/:id/assign", async (req, res) => {
  const { operatorId } = parse(z.object({ operatorId: objectId }), req.body);
  const operator = await loadActiveOperator(operatorId);
  const old = await CollectionRequest.findOne({ _id: req.params.id, status: { $in: ["APPROVED", "SCHEDULED"] } });
  if (!old) throw badRequest("Operator can be re-assigned only before collection starts");
  if (String(old.operator?.id) === String(operator.id)) throw badRequest("This operator is already assigned");

  const previous = old.operator;
  old.operator = operator;
  old.status = "APPROVED"; // new operator must confirm their own schedule
  old.schedule = undefined;
  old.timeline.push({ status: "APPROVED", note: `Operator re-assigned to ${operator.name}`, by: req.user.name });
  await old.save();

  if (previous?.id) await notify(previous.id, { title: "Request re-assigned", message: `${old.requestNo} was moved to another operator.`, type: "assigned", link: "/operator/requests" });
  await notify(operator.id, { title: "New pickup assigned", message: `${old.requestNo} in ${old.pickup.areaName} was assigned to you.`, type: "assigned", link: `/operator/requests/${old._id}` });
  await notify(old.customer.id, { title: "Operator changed", message: `${operator.name} is now handling ${old.requestNo}.`, type: "assigned", link: `/dashboard/requests/${old._id}` });
  res.json({ message: "Operator re-assigned", request: old });
});

router.patch("/requests/:id/reject", async (req, res) => {
  const { reason } = parse(z.object({ reason: z.string().trim().min(5, "Please write a rejection reason (min 5 characters)").max(500) }), req.body);
  const doc = await CollectionRequest.findOneAndUpdate(
    { _id: req.params.id, status: { $in: BEFORE_COLLECTION } },
    { $set: { status: "REJECTED", rejectionReason: reason }, $push: { timeline: { status: "REJECTED", note: reason, by: req.user.name } } },
    { returnDocument: "after" }
  );
  if (!doc) throw badRequest("A request can be rejected only before collection starts");
  await notify(doc.customer.id, { title: "Request rejected", message: `${doc.requestNo} was rejected: ${reason}`, type: "rejected", link: `/dashboard/requests/${doc._id}` });
  if (doc.operator?.id) await notify(doc.operator.id, { title: "Request rejected", message: `${doc.requestNo} was rejected by admin.`, type: "rejected", link: "/operator/requests" });
  res.json({ message: "Request rejected", request: doc });
});

router.patch("/requests/:id/cancel", async (req, res) => {
  const reason = String(req.body?.reason || "").trim().slice(0, 300) || "Cancelled by admin";
  const doc = await CollectionRequest.findOneAndUpdate(
    { _id: req.params.id, status: { $in: BEFORE_COLLECTION } },
    { $set: { status: "CANCELLED", cancelReason: reason, cancelledBy: "admin" }, $push: { timeline: { status: "CANCELLED", note: reason, by: req.user.name } } },
    { returnDocument: "after" }
  );
  if (!doc) throw badRequest("A request can be cancelled only before collection starts");
  await notify(doc.customer.id, { title: "Request cancelled", message: `${doc.requestNo} was cancelled by admin: ${reason}`, type: "cancel", link: `/dashboard/requests/${doc._id}` });
  if (doc.operator?.id) await notify(doc.operator.id, { title: "Request cancelled", message: `${doc.requestNo} was cancelled by admin.`, type: "cancel", link: "/operator/requests" });
  res.json({ message: "Request cancelled", request: doc });
});

router.delete("/requests/:id", async (req, res) => {
  const doc = await CollectionRequest.findById(req.params.id);
  if (!doc) throw notFound("Request not found");
  const hasCollection = doc.items.some((i) => i.actualWeight !== null && i.actualWeight !== undefined) || doc.collectionInfo?.date;
  const hasPayment = await Payment.exists({ request: doc._id });
  if (hasCollection || hasPayment || !["REQUESTED", "REJECTED", "CANCELLED"].includes(doc.status)) {
    throw conflict("Requests with collection or payment records cannot be deleted");
  }
  await doc.deleteOne();
  res.json({ message: "Request deleted" });
});

/* =============================== PAYMENTS =============================== */
router.get("/payments", async (req, res) => {
  const paging = getPaging(req.query, 10);
  const filter = {};
  if (req.query.status && req.query.status !== "ALL") filter.status = req.query.status;
  if (req.query.search) {
    const rx = { $regex: escapeRegex(req.query.search.trim()), $options: "i" };
    filter.$or = [{ requestNo: rx }, { transactionId: rx }];
  }
  const [items, total] = await Promise.all([
    Payment.find(filter).sort({ createdAt: -1 }).skip(paging.skip).limit(paging.limit).select("-gateway").lean(),
    Payment.countDocuments(filter),
  ]);
  res.json(paged(items, total, paging));
});

export default router;
