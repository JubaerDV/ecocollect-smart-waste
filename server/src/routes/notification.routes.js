import { Router } from "express";
import { Notification } from "../models/index.js";
import { verifyToken } from "../middleware/auth.js";
import { getPaging, paged, notFound } from "../utils/http.js";

const router = Router();
router.use(verifyToken);

// GET /api/notifications?unread=true&page=1
router.get("/", async (req, res) => {
  const paging = getPaging(req.query, 15);
  const filter = { user: req.user._id };
  if (req.query.unread === "true") filter.read = false;
  const [items, total, unread] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(paging.skip).limit(paging.limit).lean(),
    Notification.countDocuments(filter),
    Notification.countDocuments({ user: req.user._id, read: false }),
  ]);
  res.json({ ...paged(items, total, paging), unread });
});

router.patch("/read-all", async (req, res) => {
  await Notification.updateMany({ user: req.user._id, read: false }, { $set: { read: true } });
  res.json({ message: "All notifications marked as read" });
});

router.patch("/:id/read", async (req, res) => {
  const n = await Notification.findOneAndUpdate({ _id: req.params.id, user: req.user._id }, { $set: { read: true } }, { returnDocument: "after" });
  if (!n) throw notFound("Notification not found");
  res.json(n);
});

export default router;
