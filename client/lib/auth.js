import { betterAuth } from "better-auth";
import { mongodbAdapter } from "better-auth/adapters/mongodb";
import { jwt } from "better-auth/plugins";
import { createAuthMiddleware, APIError } from "better-auth/api";
import { MongoClient, ObjectId } from "mongodb";

// one MongoClient for the whole app (re-used in dev hot reload)
const g = globalThis;
const client = g._mongoClient || new MongoClient(
  process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/smart_waste",
  {
    maxPoolSize: 10,
    minPoolSize: 0,
    serverSelectionTimeoutMS: 15000,
    connectTimeoutMS: 10000,
    retryReads: true,
  }
);

// Reuse the MongoDB client in both development and production.
g._mongoClient = client;
const db = client.db();

const BD_PHONE = /^(?:\+?88)?01[3-9]\d{8}$/;

const socialProviders = {};
if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  socialProviders.google = {
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    prompt: "select_account",
  };
}

export const auth = betterAuth({
  appName: "EcoCollect",
  baseURL: process.env.BETTER_AUTH_URL || "http://localhost:3000",
  secret: process.env.BETTER_AUTH_SECRET,
  trustedOrigins: [process.env.BETTER_AUTH_URL || "http://localhost:3000"],
  database: mongodbAdapter(db),

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 64,
    autoSignIn: true,
  },
  socialProviders,

  user: {
    additionalFields: {
      // input:false → can NEVER be sent by the browser (sign up / update user)
      role: { type: "string", defaultValue: "customer", input: false },
      isActive: { type: "boolean", defaultValue: true, input: false },
      phone: { type: "string", required: false, input: true },
    },
  },

  session: {
    expiresIn: 60 * 60 * 24 * 7, // 7 days
    updateAge: 60 * 60 * 24,
  },

  hooks: {
    // extra validation for public registration
    before: createAuthMiddleware(async (ctx) => {
      if (ctx.path === "/sign-up/email") {
        const { name, phone } = ctx.body || {};
        if (!name || String(name).trim().length < 3) {
          throw new APIError("BAD_REQUEST", { message: "Full name must be at least 3 characters" });
        }
        if (!phone || !BD_PHONE.test(String(phone).trim())) {
          throw new APIError("BAD_REQUEST", { message: "Enter a valid Bangladeshi phone number (e.g. 01712345678)" });
        }
      }
      if (ctx.path === "/update-user") {
        const { phone } = ctx.body || {};
        if (phone !== undefined && phone !== "" && !BD_PHONE.test(String(phone).trim())) {
          throw new APIError("BAD_REQUEST", { message: "Enter a valid Bangladeshi phone number" });
        }
      }
    }),
  },

  databaseHooks: {
    user: {
      create: {
        // Public registration (email or Google) ALWAYS creates a customer.
        before: async (user) => ({ data: { ...user, role: "customer", isActive: true } }),
      },
    },
    session: {
      create: {
        // block login for deactivated accounts (e.g. operator deactivated by admin)
        before: async (session) => {
          const u = await db.collection("user").findOne({ _id: new ObjectId(String(session.userId)) }, { projection: { isActive: 1 } });
          if (u && u.isActive === false) {
            throw new APIError("FORBIDDEN", { message: "Your account has been deactivated. Please contact the admin." });
          }
          return { data: session };
        },
      },
    },
  },

  plugins: [
    // issues short-lived JWTs (GET /api/auth/token) + publishes keys (GET /api/auth/jwks)
    jwt({
      jwt: {
        issuer: process.env.JWT_ISSUER || process.env.BETTER_AUTH_URL || "http://localhost:3000",
        audience: process.env.JWT_AUDIENCE || "smart-waste-api",
        expirationTime: "15m",
        definePayload: ({ user }) => ({ name: user.name, email: user.email, role: user.role }),
      },
    }),
  ],
});

export const ROLE_HOME = { admin: "/admin/dashboard", operator: "/operator/dashboard", customer: "/dashboard" };
