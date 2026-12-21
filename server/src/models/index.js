import mongoose from "mongoose";

const { Schema, model, Types } = mongoose;

/* ------------------------------------------------------------------
 * Better Auth collections (created by Better Auth in the Next.js app).
 * We only READ them here (strict:false) + a few safe admin updates.
 * ------------------------------------------------------------------ */
export const User = model(
  "User",
  new Schema({}, { strict: false, collection: "user", versionKey: false })
);
export const AuthSession = model(
  "AuthSession",
  new Schema({}, { strict: false, collection: "session", versionKey: false })
);
export const AuthAccount = model(
  "AuthAccount",
  new Schema({}, { strict: false, collection: "account", versionKey: false })
);

/* ------------------------- Waste Category ------------------------- */
const categorySchema = new Schema(
  {
    name: { type: String, required: true, trim: true, unique: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    description: { type: String, required: true, trim: true },
    image: { type: String, required: true },
    pricePerKg: { type: Number, required: true, min: 0 },
    examples: [{ type: String, trim: true }],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);
export const Category = model("Category", categorySchema);

/* --------------------------- Service Area -------------------------- */
const areaSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    city: { type: String, required: true, trim: true },
    description: { type: String, default: "", trim: true },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);
areaSchema.index({ name: 1, city: 1 }, { unique: true });
export const Area = model("Area", areaSchema);

/* ------------------------- Recycling Center ------------------------ */
const centerSchema = new Schema(
  {
    name: { type: String, required: true, trim: true, unique: true },
    address: { type: String, required: true, trim: true },
    phone: { type: String, default: "" },
    acceptedCategories: [{ type: Types.ObjectId, ref: "Category" }],
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);
export const RecyclingCenter = model("RecyclingCenter", centerSchema);

/* ------------------------ Collection Request ----------------------- */
const personSchema = new Schema(
  { id: { type: Types.ObjectId }, name: String, email: String, phone: String, image: String },
  { _id: false }
);

const itemSchema = new Schema({
  // snapshot of the category at request time — never changes later
  category: { type: Types.ObjectId, ref: "Category", required: true },
  name: { type: String, required: true },
  image: String,
  unitPrice: { type: Number, required: true, min: 0 },
  estimatedWeight: { type: Number, required: true, min: 0 },
  description: { type: String, default: "" },
  wasteImage: { type: String, default: "" },
  // filled by operator after collection
  actualWeight: { type: Number, default: null },
  subtotal: { type: Number, default: null },
  // recycling (filled after payment)
  recyclableWeight: { type: Number, default: null },
  nonRecyclableWeight: { type: Number, default: null },
  recyclingCenter: { type: Types.ObjectId, ref: "RecyclingCenter", default: null },
  recyclingCenterName: { type: String, default: "" },
  processingNotes: { type: String, default: "" },
  processingStatus: { type: String, enum: ["PENDING", "PROCESSED"], default: "PENDING" },
  processedAt: Date,
});

const timelineSchema = new Schema(
  { status: String, note: String, by: String, at: { type: Date, default: Date.now } },
  { _id: false }
);

const requestSchema = new Schema(
  {
    requestNo: { type: String, required: true, unique: true },
    customer: { type: personSchema, required: true },
    items: { type: [itemSchema], validate: (v) => v.length > 0 },
    pickup: {
      address: { type: String, required: true },
      area: { type: Types.ObjectId, ref: "Area", required: true },
      areaName: String,
      city: String,
      preferredDate: { type: Date, required: true },
      timeSlot: { type: String, required: true },
      instructions: { type: String, default: "" },
    },
    schedule: { date: Date, timeSlot: String, confirmedAt: Date },
    operator: { type: personSchema, default: null },
    collectionInfo: { date: Date, proofImage: String, notes: String, recordedAt: Date },
    estimatedFee: { type: Number, required: true },
    finalFee: { type: Number, default: null },
    feeConfirmedAt: Date,
    status: {
      type: String,
      enum: ["REQUESTED", "APPROVED", "REJECTED", "SCHEDULED", "COLLECTED", "AWAITING_PAYMENT", "PAID", "COMPLETED", "CANCELLED"],
      default: "REQUESTED",
      index: true,
    },
    paymentStatus: { type: String, enum: ["UNPAID", "PENDING", "PAID", "FAILED"], default: "UNPAID", index: true },
    rejectionReason: String,
    cancelReason: String,
    cancelledBy: String,
    approvedAt: Date,
    paidAt: Date,
    completedAt: Date,
    timeline: [timelineSchema],
  },
  { timestamps: true }
);
requestSchema.index({ "customer.id": 1, createdAt: -1 });
requestSchema.index({ "operator.id": 1, status: 1 });
requestSchema.index({ "customer.name": "text", requestNo: "text" });
export const CollectionRequest = model("CollectionRequest", requestSchema);

/* ------------------------------ Payment ---------------------------- */
const paymentSchema = new Schema(
  {
    request: { type: Types.ObjectId, ref: "CollectionRequest", required: true, index: true },
    requestNo: String,
    customer: { type: Types.ObjectId, required: true, index: true },
    amount: { type: Number, required: true },
    currency: { type: String, required: true },
    provider: { type: String, default: "stripe" },
    method: { type: String, default: "card" },
    sessionId: { type: String, required: true, unique: true },
    transactionId: { type: String, default: undefined }, // Stripe payment_intent id
    status: { type: String, enum: ["PENDING", "PAID", "FAILED", "CANCELLED", "DUPLICATE"], default: "PENDING" },
    failureReason: String,
    paidAt: Date,
    verifiedAt: Date,
    gateway: { type: Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);
// one transaction id can only ever be stored once
paymentSchema.index({ transactionId: 1 }, { unique: true, partialFilterExpression: { transactionId: { $type: "string" } } });
// a collection request can only have ONE successful payment
paymentSchema.index({ request: 1 }, { unique: true, partialFilterExpression: { status: "PAID" } });
export const Payment = model("Payment", paymentSchema);

/* --------------------------- Notification -------------------------- */
const notificationSchema = new Schema(
  {
    user: { type: Types.ObjectId, required: true, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    type: { type: String, default: "info" },
    link: { type: String, default: "" },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);
export const Notification = model("Notification", notificationSchema);
