/**
 * Secure initial setup: creates the FIRST admin account.
 *   npm run seed:admin
 * Credentials come from server/.env (ADMIN_EMAIL, ADMIN_PASSWORD ...).
 * Public registration can never create an admin.
 */
import mongoose from "mongoose";
import env from "../config/env.js";
import { User } from "../models/index.js";
import { createAccount, closeAuthClient } from "../lib/authAccounts.js";

async function main() {
  const { ADMIN_NAME = "Platform Admin", ADMIN_EMAIL, ADMIN_PASSWORD, ADMIN_PHONE = "" } = process.env;
  if (!ADMIN_EMAIL || !ADMIN_PASSWORD) throw new Error("Set ADMIN_EMAIL and ADMIN_PASSWORD in server/.env");
  if (!env.authSecret) throw new Error("Set BETTER_AUTH_SECRET in server/.env (same as client)");

  await mongoose.connect(env.mongoUri);
  const existing = await User.findOne({ email: ADMIN_EMAIL.toLowerCase() }).lean();
  if (existing) {
    if (existing.role !== "admin") {
      await User.updateOne({ _id: existing._id }, { $set: { role: "admin", isActive: true } });
      console.log(`✅ Existing user ${ADMIN_EMAIL} promoted to admin`);
    } else console.log(`ℹ️  Admin ${ADMIN_EMAIL} already exists`);
  } else {
    await createAccount({ name: ADMIN_NAME, email: ADMIN_EMAIL, password: ADMIN_PASSWORD, phone: ADMIN_PHONE, role: "admin" });
    console.log(`✅ Admin created: ${ADMIN_EMAIL}`);
  }
}

main()
  .catch((e) => {
    console.error("❌", e.message);
    process.exitCode = 1;
  })
  .finally(async () => {
    await mongoose.disconnect();
    await closeAuthClient();
  });
