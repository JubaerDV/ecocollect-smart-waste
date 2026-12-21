import { Router } from "express";
import { Category, Area, CollectionRequest, User } from "../models/index.js";
import { isObjectId, notFound } from "../utils/http.js";

const router = Router();

// GET /api/public/categories  — only ACTIVE categories
router.get("/categories", async (req, res) => {
  const limit = Math.min(50, parseInt(req.query.limit, 10) || 50);
  const items = await Category.find({ isActive: true }).sort({ name: 1 }).limit(limit).lean();
  res.json(items);
});

// GET /api/public/categories/:idOrSlug
router.get("/categories/:key", async (req, res) => {
  const { key } = req.params;
  const filter = isObjectId(key) ? { _id: key } : { slug: key.toLowerCase() };
  const cat = await Category.findOne({ ...filter, isActive: true }).lean();
  if (!cat) throw notFound("Category not found");
  res.json(cat);
});

// GET /api/public/areas — only ACTIVE service areas
router.get("/areas", async (req, res) => {
  const items = await Area.find({ isActive: true }).sort({ city: 1, name: 1 }).lean();
  res.json(items);
});

// GET /api/public/impact — real numbers from the database for the home page
router.get("/impact", async (req, res) => {
  const [agg] = await CollectionRequest.aggregate([
    { $match: { status: { $in: ["COLLECTED", "AWAITING_PAYMENT", "PAID", "COMPLETED"] } } },
    {
      $facet: {
        waste: [
          { $unwind: "$items" },
          {
            $group: {
              _id: null,
              collected: { $sum: { $ifNull: ["$items.actualWeight", 0] } },
              recycled: { $sum: { $ifNull: ["$items.recyclableWeight", 0] } },
            },
          },
        ],
        completed: [{ $match: { status: "COMPLETED" } }, { $count: "n" }],
        areas: [{ $group: { _id: "$pickup.area" } }, { $count: "n" }],
      },
    },
  ]);
  const customers = await User.countDocuments({ role: "customer" });
  res.json({
    wasteCollected: agg?.waste?.[0]?.collected || 0,
    wasteRecycled: agg?.waste?.[0]?.recycled || 0,
    completedPickups: agg?.completed?.[0]?.n || 0,
    areasServed: agg?.areas?.[0]?.n || 0,
    customers,
  });
});

export default router;
