/**
 * Server-side Better Auth instance — used ONLY to create accounts that the public
 * cannot create themselves (initial Admin + Operators created by Admin).
 *
 * It points to the same MongoDB database and uses the same secret as the
 * Next.js app, so the password hash / user / account documents are 100%
 * compatible with the normal login.
 */
import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { MongoClient, ObjectId } from "mongodb";
import env from "../config/env.js";

let client;
let auth;

async function getAuth() {
  if (auth) return auth;
  client = new MongoClient(env.mongoUri);
  await client.connect();
  const db = client.db();
  auth = betterAuth({
    database: mongodbAdapter(db),
    secret: env.authSecret,
    baseURL: env.clientUrl,
    emailAndPassword: { enabled: true, autoSignIn: false, minPasswordLength: 8 },
    user: {
      additionalFields: {
        role: { type: "string", defaultValue: "customer", input: false },
        phone: { type: "string", required: false },
        isActive: { type: "boolean", defaultValue: true, input: false },
      },
    },
  });
  return auth;
}

/**
 * Create a login-able account and set its role.
 * @returns {Promise<string>} new user id
 */
export async function createAccount({ name, email, password, phone, role }) {
  const a = await getAuth();
  const result = await a.api.signUpEmail({ body: { name, email: email.toLowerCase(), password, phone } });
  const userId = result?.user?.id;
  if (!userId) throw new Error("Could not create account");
  await client
    .db()
    .collection("user")
    .updateOne({ _id: new ObjectId(userId) }, { $set: { role, isActive: true, updatedAt: new Date() } });
  return userId;
}

export async function closeAuthClient() {
  if (client) await client.close();
}
