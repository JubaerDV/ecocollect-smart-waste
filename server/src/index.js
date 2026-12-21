import express from "express";
import cors from "cors";
import helmet from "helmet";
import morgan from "morgan";
import path from "node:path";
import env from "./config/env.js";
import { connectDB } from "./config/db.js";
import publicRoutes from "./routes/public.routes.js";
import uploadRoutes from "./routes/upload.routes.js";
import customerRoutes from "./routes/customer.routes.js";
import operatorRoutes from "./routes/operator.routes.js";
import adminRoutes from "./routes/admin.routes.js";
import paymentRoutes, { webhookRouter } from "./routes/payment.routes.js";
import notificationRoutes from "./routes/notification.routes.js";
import aiRoutes from "./routes/ai.routes.js";
import { verifyToken } from "./middleware/auth.js";
import { notFoundHandler, errorHandler } from "./middleware/error.js";

const app = express();

app.set("trust proxy", 1);
app.use(helmet({ crossOriginResourcePolicy: { policy: "cross-origin" } }));
app.use(
  cors({
    origin: env.clientUrl.split(",").map((s) => s.trim()),
    credentials: true,
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE"],
    allowedHeaders: ["Content-Type", "Authorization"],
  })
);
if (env.nodeEnv !== "test") app.use(morgan("dev"));

// Stripe webhook needs the RAW body → mount before express.json()
app.use("/api/payments/webhook", webhookRouter);

app.use(express.json({ limit: "1mb" }));
app.use("/uploads", express.static(path.resolve("uploads"), { maxAge: "7d" }));

app.get("/", (req, res) => res.json({ name: "EcoCollect – Smart Waste API", status: "ok", time: new Date().toISOString() }));
app.get("/api/health", (req, res) => res.json({ status: "ok" }));

// who am I (useful to test the JWT)
app.get("/api/me", verifyToken, (req, res) => res.json(req.user));

app.use("/api/public", publicRoutes);
app.use("/api/upload", uploadRoutes);
app.use("/api/customer", customerRoutes);
app.use("/api/operator", operatorRoutes);
app.use("/api/admin", adminRoutes);
app.use("/api/payments", paymentRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/ai", aiRoutes);

app.use(notFoundHandler);
app.use(errorHandler);

connectDB()
  .then(() => {
    app.listen(env.port, () => console.log(`🚀 API running on http://localhost:${env.port}`));
  })
  .catch((err) => {
    console.error("❌ Could not connect to MongoDB:", err.message);
    process.exit(1);
  });

export default app;
