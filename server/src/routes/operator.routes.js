import { Router } from "express";
import { z } from "zod";
import { verifyToken, requireRole } from "../middleware/auth.js";
import { CollectionRequest, RecyclingCenter } from "../models/index.js";
import { parse, getPaging, paged, escapeRegex, notFound, badRequest } from "../utils/http.js";
import { TIME_SLOTS, MAX_WEIGHT_KG } from "../utils/constants.js";
import { calcFinalFee, recyclingSplitIsValid } from "../utils/fee.js";
import { notify, notifyAdmins } from "../utils/notify.js";

const router = Router();
router.use(verifyToken, requireRole("operator"));

/** Load a request ONLY if it is assigned to the logged-in operator (resource ownership). */
async function myRequest(req) {
  const doc = await CollectionRequest.findOne({ _id: req.params.id, "operator.id": req.user._id });
  if (!doc) throw notFound("Request not found or not assigned to you");
  return doc;
}

const startOfToday = () => {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  return d;
};

/* ------------------------------ Dashboard ------------------------------ */
router.get("/stats", async (req, res) => {
  const me = req.user._id;
  const [agg] = await CollectionRequest.aggregate([
    { $match: { "operator.id": me } },
    {
      $facet: {
        byStatus: [{ $group: { _id: "$status", count: { $sum: 1 } } }],
        byCategory: [
          { $unwind: "$items" },
          { $match: { "items.actualWeight": { $ne: null } } },
          { $group: { _id: "$items.name", weight: { $sum: "$items.actualWeight" } } },
          { $sort: { weight: -1 } },
        ],
        monthly: [
          { $match: { "collectionInfo.date": { $ne: null } } },
          { $unwind: "$items" },
          {
            $group: {
              _id: { y: { $year: "$collectionInfo.date" }, m: { $month: "$collectionInfo.date" } },
              weight: { $sum: { $ifNull: ["$items.actualWeight", 0] } },
              requests: { $addToSet: "$_id" },
            },
          },
          { $project: { _id: 0, year: "$_id.y", month: "$_id.m", weight: 1, requests: { $size: "$requests" } } },
          { $sort: { year: 1, month: 1 } },
          { $limit: 12 },
        ],
        totals: [
          { $unwind: "$items" },
          {
            $group: {
              _id: null,
              collected: { $sum: { $ifNull: ["$items.actualWeight", 0] } },
              recyclable: { $sum: { $ifNull: ["$items.recyclableWeight", 0] } },
              nonRecyclable: { $sum: { $ifNull: ["$items.nonRecyclableWeight", 0] } },
            },
          },
        ],
        upcoming: [
          { $match: { status: { $in: ["APPROVED", "SCHEDULED"] } } },
          { $sort: { "schedule.date": 1, "pickup.preferredDate": 1 } },
          { $limit: 5 },
          { $project: { requestNo: 1, status: 1, "customer.name": 1, pickup: 1, schedule: 1 } },
        ],
      },
    },
  ]);
  const count = (s) => agg.byStatus.find((x) => x._id === s)?.count || 0;
  res.json({
    totalAssigned: agg.byStatus.reduce((s, x) => s + x.count, 0),
    newAssigned: count("APPROVED"),
    scheduled: count("SCHEDULED"),
    collected: count("COLLECTED") + count("AWAITING_PAYMENT") + count("PAID"),
    completed: count("COMPLETED"),
    awaitingRecycling: count("PAID"),
    statusDistribution: agg.byStatus.map((x) => ({ status: x._id, count: x.count })),
    categoryDistribution: agg.byCategory.map((x) => ({ name: x._id, weight: x.weight })),
    monthly: agg.monthly,
    totals: agg.totals[0] || { collected: 0, recyclable: 0, nonRecyclable: 0 },
    upcoming: agg.upcoming,
  });
});

/* ---------------------------- Assigned requests ---------------------------- */
router.get("/requests", async (req, res) => {
  const paging = getPaging(req.query, 10);
  const filter = { "operator.id": req.user._id };
  if (req.query.status && req.query.status !== "ALL") filter.status = req.query.status;
  if (req.query.search) {
    const rx = { $regex: escapeRegex(req.query.search.trim()), $options: "i" };
    filter.$or = [{ requestNo: rx }, { "customer.name": rx }, { "pickup.areaName": rx }];
  }
  const sortMap = {
    newest: { createdAt: -1 },
    oldest: { createdAt: 1 },
    pickup: { "pickup.preferredDate": 1 },
  };
  const [items, total] = await Promise.all([
    CollectionRequest.find(filter)
      .sort(sortMap[req.query.sort] || sortMap.newest)
      .skip(paging.skip)
      .limit(paging.limit)
      .select("-timeline")
      .lean(),
    CollectionRequest.countDocuments(filter),
  ]);
  res.json(paged(items, total, paging));
});

router.get("/requests/:id", async (req, res) => {
  const doc = await myRequest(req);
  res.json({ request: doc });
});

/* ---------------------------- Step 2: schedule ---------------------------- */
const scheduleSchema = z.object({
  date: z.coerce.date(),
  timeSlot: z.enum(TIME_SLOTS, { message: "Select a valid time slot" }),
});

router.patch("/requests/:id/schedule", async (req, res) => {
  const data = parse(scheduleSchema, req.body);
  if (data.date < startOfToday()) throw badRequest("Pickup date cannot be in the past");
  const doc = await myRequest(req);
  if (!["APPROVED", "SCHEDULED"].includes(doc.status)) throw badRequest(`Cannot schedule a request that is ${doc.status}`);

  const re = doc.status === "SCHEDULED";
  doc.schedule = { date: data.date, timeSlot: data.timeSlot, confirmedAt: new Date() };
  doc.status = "SCHEDULED";
  const when = `${data.date.toDateString()} (${data.timeSlot})`;
  doc.timeline.push({ status: "SCHEDULED", note: `${re ? "Pickup rescheduled" : "Pickup scheduled"} for ${when}`, by: req.user.name });
  await doc.save();

  await notify(doc.customer.id, {
    title: re ? "Pickup rescheduled" : "Pickup scheduled",
    message: `${doc.requestNo}: pickup on ${when}.`,
    type: "schedule",
    link: `/dashboard/requests/${doc._id}`,
  });
  res.json({ message: "Pickup schedule saved", request: doc });
});

/* --------------------------- Step 3: collect --------------------------- */
const collectSchema = z.object({
  items: z
    .array(
      z.object({
        itemId: z.string().min(1),
        actualWeight: z.coerce.number().min(0, "Weight cannot be negative").max(MAX_WEIGHT_KG),
      })
    )
    .min(1),
  collectionDate: z.coerce.date(),
  proofImage: z.union([z.string().url(), z.literal("")]).optional().default(""),
  notes: z.string().trim().max(500).optional().default(""),
});

router.patch("/requests/:id/collect", async (req, res) => {
  const data = parse(collectSchema, req.body);
  if (data.collectionDate > new Date(Date.now() + 60_000)) throw badRequest("Collection date cannot be in the future");
  const doc = await myRequest(req);
  if (doc.status !== "SCHEDULED") throw badRequest("Waste can be recorded only for a SCHEDULED request");

  // every selected category must get exactly one actual weight
  const ids = doc.items.map((i) => String(i._id));
  const sent = data.items.map((i) => i.itemId);
  if (sent.length !== ids.length || !ids.every((id) => sent.includes(id))) {
    throw badRequest("Please record the actual weight for every selected waste category");
  }
  const totalWeight = data.items.reduce((s, i) => s + i.actualWeight, 0);
  if (totalWeight <= 0) throw badRequest("Total collected weight must be greater than 0");

  for (const it of doc.items) it.actualWeight = data.items.find((x) => x.itemId === String(it._id)).actualWeight;
  // final fee is calculated here on the backend using SAVED unit prices
  doc.finalFee = calcFinalFee(doc.items);
  doc.collectionInfo = { date: data.collectionDate, proofImage: data.proofImage, notes: data.notes, recordedAt: new Date() };
  doc.status = "COLLECTED";
  doc.timeline.push({ status: "COLLECTED", note: `Waste collected: ${totalWeight.toFixed(2)} kg`, by: req.user.name });
  await doc.save();

  await notify(doc.customer.id, {
    title: "Waste collected",
    message: `${doc.requestNo}: ${totalWeight.toFixed(2)} kg collected. Final fee will be confirmed shortly.`,
    type: "collected",
    link: `/dashboard/requests/${doc._id}`,
  });
  res.json({ message: "Collection recorded", request: doc });
});

/* ---------------------- Final fee confirmation ---------------------- */
router.patch("/requests/:id/confirm-fee", async (req, res) => {
  const doc = await myRequest(req);
  if (doc.status !== "COLLECTED") throw badRequest("Final fee can be confirmed only after collection");

  doc.finalFee = calcFinalFee(doc.items); // recalculated — client never sends an amount
  doc.feeConfirmedAt = new Date();
  doc.status = "AWAITING_PAYMENT";
  if (doc.paymentStatus !== "PAID") doc.paymentStatus = "UNPAID";
  doc.timeline.push({ status: "AWAITING_PAYMENT", note: `Final fee confirmed: ৳${doc.finalFee}`, by: req.user.name });
  await doc.save();

  await notify(doc.customer.id, {
    title: "Payment due",
    message: `${doc.requestNo}: final collection fee is ৳${doc.finalFee}. Please pay to continue.`,
    type: "payment",
    link: `/dashboard/requests/${doc._id}`,
  });
  res.json({ message: "Final fee confirmed", request: doc });
});

/* ------------------------- Recycling / sorting ------------------------- */
router.get("/recycling", async (req, res) => {
  const paging = getPaging(req.query, 10);
  const status = req.query.status === "COMPLETED" ? "COMPLETED" : "PAID";
  const filter = { "operator.id": req.user._id, status };
  if (req.query.search) filter.requestNo = { $regex: escapeRegex(req.query.search.trim()), $options: "i" };
  const [items, total] = await Promise.all([
    CollectionRequest.find(filter).sort({ paidAt: -1 }).skip(paging.skip).limit(paging.limit).select("-timeline").lean(),
    CollectionRequest.countDocuments(filter),
  ]);
  res.json(paged(items, total, paging));
});

router.get("/recycling-centers", async (req, res) => {
  res.json(await RecyclingCenter.find({ isActive: true }).sort({ name: 1 }).lean());
});

const recycleSchema = z.object({
  recyclableWeight: z.coerce.number().min(0, "Cannot be negative"),
  nonRecyclableWeight: z.coerce.number().min(0, "Cannot be negative"),
  recyclingCenterId: z.union([z.string().regex(/^[a-f\d]{24}$/i), z.literal("")]).optional().default(""),
  processingNotes: z.string().trim().min(3, "Processing notes are required").max(500),
});

router.patch("/requests/:id/recycling/:itemId", async (req, res) => {
  const data = parse(recycleSchema, req.body);
  const doc = await myRequest(req);
  if (doc.status !== "PAID" || doc.paymentStatus !== "PAID") throw badRequest("Recycling can be recorded only after a verified payment");

  const item = doc.items.id(req.params.itemId);
  if (!item) throw notFound("Waste item not found in this request");

  if (!recyclingSplitIsValid(item.actualWeight, data.recyclableWeight, data.nonRecyclableWeight)) {
    throw badRequest(`Recyclable + non-recyclable must equal the collected weight (${item.actualWeight} kg)`);
  }
  let center = null;
  if (data.recyclingCenterId) {
    center = await RecyclingCenter.findOne({ _id: data.recyclingCenterId, isActive: true }).lean();
    if (!center) throw badRequest("Selected recycling center is not active");
  }

  item.recyclableWeight = data.recyclableWeight;
  item.nonRecyclableWeight = data.nonRecyclableWeight;
  item.recyclingCenter = center?._id || null;
  item.recyclingCenterName = center?.name || "";
  item.processingNotes = data.processingNotes;
  item.processingStatus = "PROCESSED";
  item.processedAt = new Date();
  doc.timeline.push({ status: "PAID", note: `${item.name} processed: ${data.recyclableWeight} kg recyclable`, by: req.user.name });
  await doc.save();
  res.json({ message: `${item.name} recycling saved`, request: doc });
});

router.patch("/requests/:id/complete", async (req, res) => {
  const doc = await myRequest(req);
  if (doc.status !== "PAID") throw badRequest("Only paid requests can be completed");
  if (doc.items.some((i) => i.processingStatus !== "PROCESSED")) throw badRequest("Process every waste category before completing");

  doc.status = "COMPLETED";
  doc.completedAt = new Date();
  doc.timeline.push({ status: "COMPLETED", note: "Waste sorted and recycling completed", by: req.user.name });
  await doc.save();

  const recycled = doc.items.reduce((s, i) => s + (i.recyclableWeight || 0), 0);
  await notify(doc.customer.id, {
    title: "Recycling completed 🎉",
    message: `${doc.requestNo} is complete. ${recycled.toFixed(2)} kg of your waste was recycled.`,
    type: "completed",
    link: `/dashboard/requests/${doc._id}`,
  });
  await notifyAdmins({ title: "Request completed", message: `${doc.requestNo} completed by ${req.user.name}.`, type: "completed", link: `/admin/requests/${doc._id}` });
  res.json({ message: "Request marked as completed", request: doc });
});

export default router;
