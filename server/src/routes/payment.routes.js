import { Router } from "express";
import express from "express";
import Stripe from "stripe";
import { z } from "zod";
import env from "../config/env.js";
import { verifyToken, requireRole } from "../middleware/auth.js";
import { CollectionRequest, Payment } from "../models/index.js";
import { parse, notFound, badRequest, ApiError } from "../utils/http.js";
import { notify, notifyAdmins } from "../utils/notify.js";

const stripe = env.stripeSecret ? new Stripe(env.stripeSecret) : null;
const toMinor = (amount) => Math.round(Number(amount) * 100);

function requireStripe() {
  if (!stripe) throw new ApiError(503, "Payment gateway is not configured (STRIPE_SECRET_KEY missing)");
}

/**
 * The ONLY place where a payment can become PAID.
 * It is called with a Checkout Session that was fetched from Stripe's API
 * (server-side verification) — never with data from the browser.
 * Safe to call many times for the same session (idempotent).
 */
export async function processCheckoutSession(session) {
  const payment = await Payment.findOne({ sessionId: session.id });
  if (!payment) return { state: "UNKNOWN" };
  if (payment.status === "PAID") return { state: "PAID", payment, alreadyProcessed: true };

  const request = await CollectionRequest.findById(payment.request);
  if (!request) return { state: "UNKNOWN" };

  const paid = session.status === "complete" && session.payment_status === "paid";

  if (paid) {
    // verify the transaction details really match what we expect
    const mismatch =
      session.amount_total !== toMinor(payment.amount) ||
      session.currency !== payment.currency ||
      session.metadata?.requestId !== String(request._id) ||
      session.metadata?.paymentId !== String(payment._id);
    if (mismatch) {
      await Payment.updateOne({ _id: payment._id, status: { $ne: "PAID" } }, { $set: { status: "FAILED", failureReason: "Gateway details did not match", verifiedAt: new Date() } });
      return { state: "FAILED", payment };
    }

    const transactionId = typeof session.payment_intent === "string" ? session.payment_intent : session.payment_intent?.id || session.id;

    // atomic claim: only one caller (verify page OR webhook) can switch this to PAID
    let claimed;
    try {
      claimed = await Payment.findOneAndUpdate(
        { _id: payment._id, status: { $ne: "PAID" } },
        {
          $set: {
            status: "PAID",
            transactionId,
            method: session.payment_method_types?.[0] || "card",
            paidAt: new Date(),
            verifiedAt: new Date(),
            gateway: { sessionStatus: session.status, paymentStatus: session.payment_status, amountTotal: session.amount_total, email: session.customer_details?.email || "" },
          },
        },
        { returnDocument: "after" }
      );
    } catch (err) {
      if (err.code === 11000) {
        // another successful payment already exists for this request (unique index)
        await Payment.updateOne({ _id: payment._id }, { $set: { status: "DUPLICATE", transactionId, failureReason: "Request already paid — refund required", verifiedAt: new Date() } });
        await notifyAdmins({ title: "Duplicate payment detected", message: `A second payment (${transactionId}) was made for ${payment.requestNo}. Please refund it from Stripe.`, type: "payment", link: `/admin/requests/${request._id}` });
        return { state: "DUPLICATE", payment };
      }
      throw err;
    }
    if (!claimed) return { state: "PAID", payment: await Payment.findById(payment._id), alreadyProcessed: true };

    const updated = await CollectionRequest.findOneAndUpdate(
      { _id: request._id, paymentStatus: { $ne: "PAID" } },
      {
        $set: { paymentStatus: "PAID", status: "PAID", paidAt: new Date() },
        $push: { timeline: { status: "PAID", note: `Payment verified (৳${payment.amount}, ${transactionId})`, by: "Payment gateway" } },
      },
      { returnDocument: "after" }
    );
    if (updated) {
      await notify(updated.customer.id, { title: "Payment successful", message: `৳${payment.amount} received for ${updated.requestNo}. Thank you!`, type: "payment", link: `/dashboard/payments` });
      if (updated.operator?.id) await notify(updated.operator.id, { title: "Ready for recycling", message: `${updated.requestNo} is paid. Please record sorting & recycling.`, type: "payment", link: `/operator/recycling` });
      await notifyAdmins({ title: "Payment received", message: `৳${payment.amount} received for ${updated.requestNo}.`, type: "payment", link: `/admin/requests/${updated._id}` });
    }
    return { state: "PAID", payment: claimed };
  }

  // not paid
  if (session.status === "expired") {
    await markFailed(payment, request, "CANCELLED", "Checkout session expired or was cancelled");
    return { state: "CANCELLED", payment };
  }
  if (session.status === "complete" && session.payment_status === "unpaid") {
    await markFailed(payment, request, "FAILED", "Payment was not completed");
    return { state: "FAILED", payment };
  }
  return { state: "PENDING", payment }; // still open
}

async function markFailed(payment, request, status, reason) {
  await Payment.updateOne({ _id: payment._id, status: { $ne: "PAID" } }, { $set: { status, failureReason: reason, verifiedAt: new Date() } });
  // a failed payment must NEVER mark the request as paid — only update payment status
  const otherOpen = await Payment.exists({ request: request._id, status: "PENDING", _id: { $ne: payment._id } });
  if (otherOpen) return; // a newer checkout session is still open
  const res = await CollectionRequest.updateOne({ _id: request._id, paymentStatus: { $ne: "PAID" } }, { $set: { paymentStatus: "FAILED" } });
  if (res.modifiedCount) {
    await notify(request.customer.id, { title: status === "CANCELLED" ? "Payment cancelled" : "Payment failed", message: `${request.requestNo}: ${reason}. You can retry the payment anytime.`, type: "payment", link: `/dashboard/requests/${request._id}` });
  }
}

/* ============================== Stripe webhook ============================== */
// mounted BEFORE express.json() because Stripe needs the raw body for signature check
export const webhookRouter = Router();
webhookRouter.post("/", express.raw({ type: "application/json" }), async (req, res) => {
  if (!stripe || !env.stripeWebhookSecret) return res.status(400).send("Webhook not configured");
  let event;
  try {
    event = stripe.webhooks.constructEvent(req.body, req.headers["stripe-signature"], env.stripeWebhookSecret);
  } catch (err) {
    return res.status(400).send(`Webhook signature error: ${err.message}`);
  }
  if (["checkout.session.completed", "checkout.session.async_payment_succeeded", "checkout.session.async_payment_failed", "checkout.session.expired"].includes(event.type)) {
    // re-fetch from Stripe instead of trusting the event body
    const session = await stripe.checkout.sessions.retrieve(event.data.object.id);
    await processCheckoutSession(session);
  }
  res.json({ received: true });
});

/* ============================== Customer API ============================== */
const router = Router();
router.use(verifyToken, requireRole("customer"));

// POST /api/payments/checkout  { requestId }
router.post("/checkout", async (req, res) => {
  requireStripe();
  const { requestId } = parse(z.object({ requestId: z.string().regex(/^[a-f\d]{24}$/i) }), req.body);
  const request = await CollectionRequest.findOne({ _id: requestId, "customer.id": req.user._id });
  if (!request) throw notFound("Request not found");
  if (request.paymentStatus === "PAID" || (await Payment.exists({ request: request._id, status: "PAID" }))) {
    throw badRequest("This request is already paid");
  }
  if (request.status !== "AWAITING_PAYMENT") throw badRequest("Payment is not available for this request yet");
  if (!request.finalFee || request.finalFee <= 0) throw badRequest("Final fee is not ready");

  // close any older open sessions so the customer can never pay twice for one request
  const open = await Payment.find({ request: request._id, status: "PENDING" });
  for (const p of open) {
    try {
      const s = await stripe.checkout.sessions.retrieve(p.sessionId);
      if (s.status === "complete") {
        const result = await processCheckoutSession(s);
        if (result.state === "PAID") throw badRequest("This request is already paid");
      } else if (s.status === "open") {
        await stripe.checkout.sessions.expire(p.sessionId);
      }
    } catch (err) {
      if (err instanceof ApiError) throw err;
    }
    await Payment.updateOne({ _id: p._id, status: "PENDING" }, { $set: { status: "CANCELLED", failureReason: "Replaced by a new checkout session" } });
  }

  const amount = request.finalFee;
  const payment = new Payment({
    request: request._id,
    requestNo: request.requestNo,
    customer: req.user._id,
    amount,
    currency: env.currency,
    sessionId: `tmp_${request._id}_${Date.now()}`,
  });

  const session = await stripe.checkout.sessions.create({
    mode: "payment",
    customer_email: req.user.email,
    client_reference_id: String(request._id),
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: env.currency,
          unit_amount: toMinor(amount),
          product_data: {
            name: `Waste collection fee — ${request.requestNo}`,
            description: request.items.map((i) => `${i.name}: ${i.actualWeight} kg × ৳${i.unitPrice}`).join(", ").slice(0, 490),
          },
        },
      },
    ],
    metadata: { requestId: String(request._id), paymentId: String(payment._id), requestNo: request.requestNo },
    success_url: `${env.clientUrl}/dashboard/payments/result?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${env.clientUrl}/dashboard/payments/result?cancelled=1&request=${request._id}`,
    expires_at: Math.floor(Date.now() / 1000) + 60 * 60, // 1 hour
  });

  payment.sessionId = session.id;
  await payment.save();
  await CollectionRequest.updateOne({ _id: request._id, paymentStatus: { $ne: "PAID" } }, { $set: { paymentStatus: "PENDING" } });

  res.status(201).json({ url: session.url, sessionId: session.id });
});

// POST /api/payments/verify  { sessionId }   — called by the result page
router.post("/verify", async (req, res) => {
  requireStripe();
  const { sessionId } = parse(z.object({ sessionId: z.string().startsWith("cs_", "Invalid session") }), req.body);
  const payment = await Payment.findOne({ sessionId, customer: req.user._id });
  if (!payment) throw notFound("Payment session not found");

  // server-side verification with Stripe — never trust the success URL
  const session = await stripe.checkout.sessions.retrieve(sessionId);
  const result = await processCheckoutSession(session);
  const fresh = await Payment.findById(payment._id).select("-gateway").lean();
  res.json({ state: result.state, payment: fresh });
});

// POST /api/payments/cancel  { requestId }  — customer came back from Stripe's cancel URL
router.post("/cancel", async (req, res) => {
  requireStripe();
  const { requestId } = parse(z.object({ requestId: z.string().regex(/^[a-f\d]{24}$/i) }), req.body);
  const request = await CollectionRequest.findOne({ _id: requestId, "customer.id": req.user._id }).lean();
  if (!request) throw notFound("Request not found");

  const pending = await Payment.find({ request: request._id, customer: req.user._id, status: "PENDING" });
  let state = request.paymentStatus === "PAID" ? "PAID" : "CANCELLED";
  for (const p of pending) {
    let session = await stripe.checkout.sessions.retrieve(p.sessionId);
    if (session.status === "open") session = await stripe.checkout.sessions.expire(p.sessionId);
    const result = await processCheckoutSession(session);
    if (result.state === "PAID") state = "PAID";
  }
  if (!pending.length && request.paymentStatus === "PENDING") {
    await CollectionRequest.updateOne({ _id: request._id, paymentStatus: "PENDING" }, { $set: { paymentStatus: "FAILED" } });
  }
  res.json({ state, requestId: String(request._id) });
});

export default router;
