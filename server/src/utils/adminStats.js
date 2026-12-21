import { CollectionRequest, Payment, User } from "../models/index.js";

const ACTIVE_COLLECTED = ["COLLECTED", "AWAITING_PAYMENT", "PAID", "COMPLETED"];

/**
 * All admin dashboard numbers come from ONE $facet aggregation on the
 * collection requests + one on payments + user counts.
 * Nothing is hard-coded — every value is calculated from real records.
 */
export async function getAdminStats() {
  const since = new Date();
  since.setMonth(since.getMonth() - 11);
  since.setDate(1);
  since.setHours(0, 0, 0, 0);

  const [reqAgg] = await CollectionRequest.aggregate([
    {
      $facet: {
        // Collection request status distribution
        statusDistribution: [{ $group: { _id: "$status", count: { $sum: 1 } } }, { $project: { _id: 0, status: "$_id", count: 1 } }, { $sort: { count: -1 } }],

        // Monthly collection requests (last 12 months)
        monthlyRequests: [
          { $match: { createdAt: { $gte: since } } },
          {
            $group: {
              _id: { y: { $year: "$createdAt" }, m: { $month: "$createdAt" } },
              requests: { $sum: 1 },
              completed: { $sum: { $cond: [{ $eq: ["$status", "COMPLETED"] }, 1, 0] } },
            },
          },
          { $project: { _id: 0, year: "$_id.y", month: "$_id.m", requests: 1, completed: 1 } },
          { $sort: { year: 1, month: 1 } },
        ],

        // Total collected waste by category
        categoryDistribution: [
          { $match: { status: { $in: ACTIVE_COLLECTED } } },
          { $unwind: "$items" },
          {
            $group: {
              _id: "$items.category",
              name: { $last: "$items.name" },
              collected: { $sum: { $ifNull: ["$items.actualWeight", 0] } },
              recyclable: { $sum: { $ifNull: ["$items.recyclableWeight", 0] } },
              requests: { $sum: 1 },
            },
          },
          { $project: { _id: 0, categoryId: "$_id", name: 1, collected: { $round: ["$collected", 2] }, recyclable: { $round: ["$recyclable", 2] }, requests: 1 } },
          { $sort: { collected: -1 } },
        ],

        // Total recyclable vs non recyclable
        recycling: [
          { $unwind: "$items" },
          {
            $group: {
              _id: null,
              collected: { $sum: { $cond: [{ $in: ["$status", ACTIVE_COLLECTED] }, { $ifNull: ["$items.actualWeight", 0] }, 0] } },
              recyclable: { $sum: { $ifNull: ["$items.recyclableWeight", 0] } },
              nonRecyclable: { $sum: { $ifNull: ["$items.nonRecyclableWeight", 0] } },
            },
          },
        ],

        // Monthly waste collection statistics (by collection date)
        monthlyWaste: [
          { $match: { "collectionInfo.date": { $gte: since } } },
          { $unwind: "$items" },
          {
            $group: {
              _id: { y: { $year: "$collectionInfo.date" }, m: { $month: "$collectionInfo.date" } },
              collected: { $sum: { $ifNull: ["$items.actualWeight", 0] } },
              recyclable: { $sum: { $ifNull: ["$items.recyclableWeight", 0] } },
            },
          },
          { $project: { _id: 0, year: "$_id.y", month: "$_id.m", collected: { $round: ["$collected", 2] }, recyclable: { $round: ["$recyclable", 2] } } },
          { $sort: { year: 1, month: 1 } },
        ],

        // Area-wise collection statistics
        areaStats: [
          {
            $group: {
              _id: "$pickup.area",
              area: { $last: "$pickup.areaName" },
              city: { $last: "$pickup.city" },
              requests: { $sum: 1 },
              completed: { $sum: { $cond: [{ $eq: ["$status", "COMPLETED"] }, 1, 0] } },
              revenue: { $sum: { $cond: [{ $eq: ["$paymentStatus", "PAID"] }, { $ifNull: ["$finalFee", 0] }, 0] } },
              collected: { $sum: { $sum: { $map: { input: "$items", as: "i", in: { $ifNull: ["$$i.actualWeight", 0] } } } } },
            },
          },
          { $project: { _id: 0, areaId: "$_id", area: 1, city: 1, requests: 1, completed: 1, revenue: { $round: ["$revenue", 2] }, collected: { $round: ["$collected", 2] } } },
          { $sort: { requests: -1 } },
          { $limit: 10 },
        ],

        // Recycling center performance
        centerPerformance: [
          { $unwind: "$items" },
          { $match: { "items.processingStatus": "PROCESSED", "items.recyclingCenter": { $ne: null } } },
          {
            $group: {
              _id: "$items.recyclingCenter",
              processedKg: { $sum: { $ifNull: ["$items.actualWeight", 0] } },
              recycledKg: { $sum: { $ifNull: ["$items.recyclableWeight", 0] } },
              batches: { $sum: 1 },
            },
          },
          { $lookup: { from: "recyclingcenters", localField: "_id", foreignField: "_id", as: "center" } },
          { $unwind: { path: "$center", preserveNullAndEmptyArrays: true } },
          {
            $project: {
              _id: 0,
              centerId: "$_id",
              name: { $ifNull: ["$center.name", "Deleted center"] },
              processedKg: { $round: ["$processedKg", 2] },
              recycledKg: { $round: ["$recycledKg", 2] },
              batches: 1,
              recyclingRate: { $cond: [{ $gt: ["$processedKg", 0] }, { $round: [{ $multiply: [{ $divide: ["$recycledKg", "$processedKg"] }, 100] }, 1] }, 0] },
            },
          },
          { $sort: { recycledKg: -1 } },
        ],

        recent: [
          { $sort: { createdAt: -1 } },
          { $limit: 6 },
          { $project: { requestNo: 1, status: 1, paymentStatus: 1, "customer.name": 1, "pickup.areaName": 1, estimatedFee: 1, createdAt: 1 } },
        ],
      },
    },
  ]);

  const [payAgg] = await Payment.aggregate([
    { $match: { status: "PAID" } },
    {
      $facet: {
        total: [{ $group: { _id: null, revenue: { $sum: "$amount" }, count: { $sum: 1 } } }],
        monthly: [
          { $match: { paidAt: { $gte: since } } },
          { $group: { _id: { y: { $year: "$paidAt" }, m: { $month: "$paidAt" } }, revenue: { $sum: "$amount" }, payments: { $sum: 1 } } },
          { $project: { _id: 0, year: "$_id.y", month: "$_id.m", revenue: { $round: ["$revenue", 2] }, payments: 1 } },
          { $sort: { year: 1, month: 1 } },
        ],
      },
    },
  ]);

  const [customers, operators] = await Promise.all([User.countDocuments({ role: "customer" }), User.countDocuments({ role: "operator" })]);

  const status = (s) => reqAgg.statusDistribution.find((x) => x.status === s)?.count || 0;
  const rec = reqAgg.recycling[0] || { collected: 0, recyclable: 0, nonRecyclable: 0 };

  return {
    cards: {
      totalCustomers: customers,
      totalOperators: operators,
      totalRequests: reqAgg.statusDistribution.reduce((s, x) => s + x.count, 0),
      pendingRequests: status("REQUESTED"),
      scheduledPickups: status("SCHEDULED"),
      completedRequests: status("COMPLETED"),
      totalWasteCollected: Math.round(rec.collected * 100) / 100,
      totalRecycledWaste: Math.round(rec.recyclable * 100) / 100,
      totalRevenue: Math.round((payAgg.total[0]?.revenue || 0) * 100) / 100,
    },
    statusDistribution: reqAgg.statusDistribution,
    monthlyRequests: reqAgg.monthlyRequests,
    monthlyRevenue: payAgg.monthly,
    monthlyWaste: reqAgg.monthlyWaste,
    categoryDistribution: reqAgg.categoryDistribution,
    recycling: { recyclable: Math.round(rec.recyclable * 100) / 100, nonRecyclable: Math.round(rec.nonRecyclable * 100) / 100 },
    areaStats: reqAgg.areaStats,
    centerPerformance: reqAgg.centerPerformance,
    recent: reqAgg.recent,
  };
}
