import { Router } from "express";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { GoogleGenAI } from "@google/genai";
import env from "../config/env.js";
import { Category, Area } from "../models/index.js";
import { parse, ApiError } from "../utils/http.js";

const router = Router();
const ai = env.geminiKey ? new GoogleGenAI({ apiKey: env.geminiKey }) : null;

router.use(
  rateLimit({
    windowMs: 60_000,
    limit: 15,
    standardHeaders: "draft-8",
    legacyHeaders: false,
    message: { message: "Too many messages. Please wait a minute and try again." },
  })
);

const chatSchema = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().trim().min(1).max(1500) }))
    .min(1)
    .max(20),
});

async function buildSystemPrompt() {
  // Only PUBLIC, real platform data is given to the model (categories, prices, areas).
  const [cats, areas] = await Promise.all([
    Category.find({ isActive: true }).select("name pricePerKg examples description").lean(),
    Area.find({ isActive: true }).select("name city").lean(),
  ]);
  const catText = cats.length
    ? cats.map((c) => `- ${c.name}: ৳${c.pricePerKg}/kg. ${c.description} Examples: ${(c.examples || []).join(", ") || "n/a"}`).join("\n")
    : "- (no active categories right now)";
  const areaText = areas.length ? areas.map((a) => `${a.name} (${a.city})`).join(", ") : "(none right now)";

  return `You are "EcoBot", the friendly recycling assistant of EcoCollect — a Smart Waste Collection & Recycling Platform in Bangladesh.

You help users with:
- how to sort waste and which category an item belongs to
- recycling tips, reducing waste, composting, safe disposal of e-waste / hazardous items
- how the platform works: Submit request -> Admin approves and assigns operator -> Operator schedules & collects -> Customer pays the final fee (actual weight × saved price per kg) -> Waste is sorted & recycled.

Platform facts you MAY use (live from the database):
Active waste categories and prices:
${catText}
Active service areas: ${areaText}

Strict rules:
- NEVER invent collection records, request numbers, payment information, user data or platform statistics. You cannot see any user's account. If asked, tell the user to check their dashboard (My Requests / Payment History).
- If you do not know something, say so honestly.
- Keep answers short, friendly and practical (use bullet points when helpful). Reply in the user's language (English or Bangla).
- Politely refuse topics unrelated to waste, recycling, environment or this platform.`;
}

// POST /api/ai/chat  { messages: [{role, content}] }
router.post("/chat", async (req, res) => {
  if (!ai) throw new ApiError(503, "AI assistant is not configured (GEMINI_API_KEY missing)");
  const { messages } = parse(chatSchema, req.body);
  if (messages[messages.length - 1].role !== "user") throw new ApiError(400, "Last message must be from the user");

  try {
    const response = await ai.models.generateContent({
      model: env.geminiModel,
      contents: messages.map((m) => ({ role: m.role === "assistant" ? "model" : "user", parts: [{ text: m.content }] })),
      config: { systemInstruction: await buildSystemPrompt(), temperature: 0.4, maxOutputTokens: 1024 },
    });
    const text = response.text?.trim();
    if (!text) throw new Error("Empty AI response");
    res.json({ reply: text });
  } catch (err) {
    console.error("Gemini error:", err.message);
    throw new ApiError(502, "The AI assistant is having trouble right now. Please try again.");
  }
});

export default router;
