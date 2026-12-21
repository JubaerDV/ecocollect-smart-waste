"use client";
import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { MessageCircle, X, Send, Bot, RotateCcw } from "lucide-react";
import { api } from "@/lib/api";

const WELCOME = {
  role: "assistant",
  content: "Hi! I'm EcoBot 🌱 Ask me how to sort your waste, what can be recycled, or how pickups and payments work.",
};
const SUGGESTIONS = ["Which category is a used phone charger?", "How is my final fee calculated?", "How do I prepare plastic for pickup?"];

/** tiny safe formatter: **bold**, bullet lists, paragraphs (no HTML injection) */
function Formatted({ text }) {
  const blocks = text.split(/\n{2,}/);
  return (
    <div className="chat-md">
      {blocks.map((b, i) => {
        const lines = b.split("\n");
        if (lines.every((l) => /^\s*([-*•]|\d+\.)\s+/.test(l))) {
          return (
            <ul key={i}>
              {lines.map((l, j) => (
                <li key={j}>{bold(l.replace(/^\s*([-*•]|\d+\.)\s+/, ""))}</li>
              ))}
            </ul>
          );
        }
        return <p key={i}>{lines.map((l, j) => [j > 0 && <br key={`b${j}`} />, bold(l)])}</p>;
      })}
    </div>
  );
}
function bold(line) {
  return line.split(/(\*\*[^*]+\*\*)/g).map((part, i) => (part.startsWith("**") ? <strong key={i}>{part.slice(2, -2)}</strong> : part));
}

export default function ChatWidget() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([WELCOME]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const endRef = useRef(null);

  useEffect(() => endRef.current?.scrollIntoView({ behavior: "smooth" }), [messages, loading]);

  if (pathname?.startsWith("/api")) return null;

  async function send(text) {
    const content = (text ?? input).trim();
    if (!content || loading) return;
    if (content.length > 1500) return setError("Message is too long (max 1500 characters).");
    const next = [...messages, { role: "user", content }];
    setMessages(next);
    setInput("");
    setError("");
    setLoading(true);
    try {
      const history = next.filter((m) => m !== WELCOME).slice(-12);
      const data = await api("/api/ai/chat", { method: "POST", auth: false, body: { messages: history } });
      setMessages((m) => [...m, { role: "assistant", content: data.reply }]);
    } catch (err) {
      setError(err.message || "The assistant could not answer. Try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <>
      <AnimatePresence>
        {open && (
          <motion.section
            initial={{ opacity: 0, y: 24, scale: 0.96 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 24, scale: 0.96 }}
            transition={{ type: "spring", damping: 24, stiffness: 300 }}
            className="fixed bottom-24 right-4 z-50 flex h-[min(560px,calc(100vh-8rem))] w-[calc(100vw-2rem)] max-w-sm flex-col overflow-hidden rounded-2xl border border-base-300 bg-base-100 shadow-2xl"
            aria-label="EcoBot recycling assistant"
          >
            <header className="flex items-center gap-3 bg-neutral px-4 py-3 text-neutral-content">
              <span className="grid h-9 w-9 place-items-center rounded-full bg-accent text-accent-content">
                <Bot className="h-5 w-5" />
              </span>
              <div className="flex-1">
                <p className="font-semibold leading-tight">EcoBot</p>
                <p className="text-xs text-neutral-content/70">AI recycling assistant</p>
              </div>
              <button className="btn btn-ghost btn-xs btn-square text-neutral-content" title="Clear chat" onClick={() => (setMessages([WELCOME]), setError(""))}>
                <RotateCcw className="h-4 w-4" />
              </button>
              <button className="btn btn-ghost btn-xs btn-square text-neutral-content" onClick={() => setOpen(false)} aria-label="Close chat">
                <X className="h-4 w-4" />
              </button>
            </header>

            <div className="flex-1 space-y-3 overflow-y-auto bg-base-200/50 p-4">
              {messages.map((m, i) => (
                <div key={i} className={`chat ${m.role === "user" ? "chat-end" : "chat-start"}`}>
                  <div className={`chat-bubble text-sm ${m.role === "user" ? "chat-bubble-primary" : "bg-base-100 text-base-content shadow-sm"}`}>
                    {m.role === "assistant" ? <Formatted text={m.content} /> : m.content}
                  </div>
                </div>
              ))}
              {messages.length === 1 && (
                <div className="flex flex-wrap gap-2 pt-1">
                  {SUGGESTIONS.map((s) => (
                    <button key={s} className="btn btn-xs btn-outline btn-primary h-auto py-1 text-left font-normal normal-case" onClick={() => send(s)}>
                      {s}
                    </button>
                  ))}
                </div>
              )}
              {loading && (
                <div className="chat chat-start">
                  <div className="chat-bubble bg-base-100 shadow-sm">
                    <span className="loading loading-dots loading-sm text-primary" />
                  </div>
                </div>
              )}
              {error && <div className="alert alert-error alert-soft py-2 text-xs">{error}</div>}
              <div ref={endRef} />
            </div>

            <form
              className="flex gap-2 border-t border-base-300 p-3"
              onSubmit={(e) => {
                e.preventDefault();
                send();
              }}
            >
              <input
                className="input input-bordered input-sm flex-1"
                placeholder="Ask about recycling..."
                value={input}
                maxLength={1500}
                onChange={(e) => setInput(e.target.value)}
                disabled={loading}
              />
              <button className="btn btn-primary btn-sm btn-square" disabled={loading || !input.trim()} aria-label="Send">
                <Send className="h-4 w-4" />
              </button>
            </form>
            <p className="pb-2 text-center text-[10px] text-base-content/40">AI answers can be wrong. It cannot see your account data.</p>
          </motion.section>
        )}
      </AnimatePresence>

      <motion.button
        whileHover={{ scale: 1.06 }}
        whileTap={{ scale: 0.95 }}
        onClick={() => setOpen((o) => !o)}
        className="btn btn-primary btn-circle fixed bottom-5 right-4 z-50 h-14 w-14 shadow-xl"
        aria-label={open ? "Close assistant" : "Open recycling assistant"}
      >
        {open ? <X className="h-6 w-6" /> : <MessageCircle className="h-6 w-6" />}
      </motion.button>
    </>
  );
}
