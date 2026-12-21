import { Notification, User } from "../models/index.js";

/** Create an in-app notification for one or more users. Never throws. */
export async function notify(userIds, { title, message, type = "info", link = "" }) {
  try {
    const ids = (Array.isArray(userIds) ? userIds : [userIds]).filter(Boolean);
    if (!ids.length) return;
    await Notification.insertMany(ids.map((user) => ({ user, title, message, type, link })));
  } catch (err) {
    console.error("notify failed:", err.message);
  }
}

export async function notifyAdmins(payload) {
  const admins = await User.find({ role: "admin" }, { _id: 1 }).lean();
  await notify(admins.map((a) => a._id), payload);
}
