"use client";
import Link from "next/link";
import { useState } from "react";
import { motion } from "framer-motion";
import {
  ArrowRight, Truck, Scale, ShieldCheck, Recycle, BellRing, Leaf, ClipboardList, UserCheck,
  CreditCard, Factory, Droplets, Wind, TreePine, Sparkles, ChevronDown, Quote,
} from "lucide-react";
import { useSession } from "@/lib/auth-client";
import { api } from "@/lib/api";
import { useApi, CardGridSkeleton, EmptyState } from "@/components/ui";
import { CategoryCard, CategoryDetailsModal } from "@/components/CategoryCard";
import { kg } from "@/lib/constants";

const fadeUp = {
  initial: { opacity: 0, y: 24 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-60px" },
  transition: { duration: 0.5 },
};

export function SectionHead({ eyebrow, title, text, center = true }) {
  return (
    <motion.div {...fadeUp} className={`mb-12 ${center ? "mx-auto max-w-2xl text-center" : "max-w-2xl"}`}>
      <span className="eyebrow">
        <Leaf className="h-3.5 w-3.5" /> {eyebrow}
      </span>
      <h2 className="h-section mt-4">{title}</h2>
      {text && <p className="mt-3 text-base-content/65">{text}</p>}
    </motion.div>
  );
}

export function usePickupHref() {
  const { data } = useSession();
  const role = data?.user?.role;
  if (!data?.user) return "/login?redirect=/dashboard/request-pickup";
  if (role === "customer") return "/dashboard/request-pickup";
  return role === "admin" ? "/admin/dashboard" : "/operator/dashboard";
}

/* ------------------------------ 1. HERO ------------------------------ */
export function Hero() {
  const pickupHref = usePickupHref();
  return (
    <section className="relative overflow-hidden">
      <div className="pointer-events-none absolute -left-40 -top-40 h-[28rem] w-[28rem] rounded-full bg-accent/25 blur-3xl" />
      <div className="pointer-events-none absolute -right-32 top-32 h-80 w-80 rounded-full bg-primary/10 blur-3xl" />
      <div className="container-x relative grid items-center gap-12 py-14 md:py-20 lg:grid-cols-2">
        <motion.div initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
          <span className="eyebrow">
            <Sparkles className="h-3.5 w-3.5" /> Doorstep pickup · Pay by weight
          </span>
          <h1 className="mt-5 font-display text-4xl font-semibold leading-[1.08] text-neutral sm:text-5xl lg:text-6xl">
            Your waste, <span className="relative whitespace-nowrap text-primary">
              collected
              <svg className="absolute -bottom-2 left-0 w-full" viewBox="0 0 200 12" fill="none" aria-hidden="true">
                <path d="M2 9c40-6 120-8 196-3" stroke="#c3e55a" strokeWidth="5" strokeLinecap="round" />
              </svg>
            </span>{" "}
            and given a second life.
          </h1>
          <p className="mt-6 max-w-xl text-lg leading-relaxed text-base-content/70">
            Book a pickup in two minutes. A verified operator collects, weighs and sorts your plastic, paper, metal, glass, e-waste and organic waste —
            and you can see exactly how much of it was recycled.
          </p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link href={pickupHref} className="btn btn-primary btn-lg gap-2 shadow-lg shadow-primary/20">
              <Truck className="h-5 w-5" /> Request Waste Pickup
            </Link>
            <Link href="/services" className="btn btn-outline btn-lg gap-2">
              Explore Services <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
          <div className="mt-8 flex flex-wrap items-center gap-6 text-sm text-base-content/65">
            <span className="flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-primary" /> Verified operators
            </span>
            <span className="flex items-center gap-2">
              <Scale className="h-4 w-4 text-primary" /> Transparent per-kg pricing
            </span>
            <span className="flex items-center gap-2">
              <Recycle className="h-4 w-4 text-primary" /> Recycling report
            </span>
          </div>
        </motion.div>
        <motion.div initial={{ opacity: 0, scale: 0.94 }} animate={{ opacity: 1, scale: 1 }} transition={{ duration: 0.7, delay: 0.1 }} className="relative">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/hero-banner.svg" alt="EcoCollect truck collecting sorted recycling bins in the city" className="w-full drop-shadow-xl" />
          <motion.div
            animate={{ y: [0, -8, 0] }}
            transition={{ repeat: Infinity, duration: 4 }}
            className="card-soft absolute -bottom-4 left-4 hidden items-center gap-3 px-4 py-3 sm:flex"
          >
            <span className="grid h-10 w-10 place-items-center rounded-full bg-accent text-accent-content">
              <Leaf className="h-5 w-5" />
            </span>
            <div>
              <p className="text-xs text-base-content/60">Every pickup ends with</p>
              <p className="text-sm font-semibold">a recycling summary</p>
            </div>
          </motion.div>
        </motion.div>
      </div>
    </section>
  );
}

/* ------------------------ 2. DYNAMIC CATEGORIES ------------------------ */
export function CategoriesSection() {
  const { data, loading, error } = useApi(() => api("/api/public/categories", { auth: false }), []);
  const [selected, setSelected] = useState(null);
  return (
    <section className="section bg-base-200/60">
      <div className="container-x">
        <SectionHead eyebrow="What we collect" title="Waste categories we pick up" text="Live from our system — only categories that are currently accepted are shown here." />
        {loading ? (
          <CardGridSkeleton count={6} />
        ) : error ? (
          <EmptyState title="Could not load categories" text={error.message} />
        ) : !data?.length ? (
          <EmptyState title="No active categories yet" text="Categories added by the admin will appear here." />
        ) : (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {data.slice(0, 6).map((c, i) => (
              <CategoryCard key={c._id} category={c} index={i} onLearnMore={setSelected} />
            ))}
          </div>
        )}
        <div className="mt-10 text-center">
          <Link href="/waste-categories" className="btn btn-outline btn-primary">
            View all categories & prices
          </Link>
        </div>
      </div>
      <CategoryDetailsModal category={selected} onClose={() => setSelected(null)} />
    </section>
  );
}

/* ---------------------------- 3. WHY CHOOSE ---------------------------- */
const BENEFITS = [
  { icon: Truck, title: "Doorstep collection", text: "Pick a date and time slot that suits you. Our operator comes to your home, shop or office." },
  { icon: Scale, title: "Fair, weight-based fee", text: "You see the price per kg up front. The final bill uses the actual weight — never a guess." },
  { icon: ShieldCheck, title: "Verified operators", text: "Every operator is created and managed by our admin team, so you always know who is coming." },
  { icon: CreditCard, title: "Secure online payment", text: "Pay with card through Stripe. Payments are verified on our server before anything is marked paid." },
  { icon: Recycle, title: "Real recycling report", text: "See how many kilograms were recycled and which recycling center processed your waste." },
  { icon: BellRing, title: "Live status updates", text: "Get notified when your request is approved, scheduled, collected, paid and completed." },
];

export function WhyChooseUs() {
  return (
    <section className="section">
      <div className="container-x">
        <SectionHead eyebrow="Why EcoCollect" title="Built to make proper disposal the easy choice" />
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {BENEFITS.map((b, i) => (
            <motion.div key={b.title} {...fadeUp} transition={{ duration: 0.45, delay: (i % 3) * 0.08 }} className="card-soft h-full p-6 transition hover:-translate-y-1">
              <div className="grid h-12 w-12 place-items-center rounded-xl bg-primary text-primary-content">
                <b.icon className="h-6 w-6" />
              </div>
              <h3 className="mt-5 font-display text-xl font-semibold text-neutral">{b.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-base-content/70">{b.text}</p>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}

/* ---------------------------- 4. HOW IT WORKS ---------------------------- */
const STEPS = [
  { icon: ClipboardList, title: "Submit a request", text: "Choose categories, estimated weight, address and a preferred slot." },
  { icon: UserCheck, title: "Admin approves", text: "Our team reviews it and assigns a nearby verified operator." },
  { icon: Truck, title: "Operator collects", text: "The operator confirms the schedule, collects and weighs the waste." },
  { icon: CreditCard, title: "You pay the fee", text: "Final fee = actual weight × saved price. Pay securely online." },
  { icon: Factory, title: "Sorted & recycled", text: "Waste is sorted and sent to recycling centers. You get the report." },
];

export function HowItWorks() {
  return (
    <section className="section relative overflow-hidden bg-neutral text-neutral-content">
      <div className="bg-grain absolute inset-0 -z-0" />
      <div className="container-x relative">
        <motion.div {...fadeUp} className="mx-auto mb-14 max-w-2xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-semibold uppercase tracking-widest text-accent">
            <Leaf className="h-3.5 w-3.5" /> How it works
          </span>
          <h2 className="mt-4 font-display text-3xl font-semibold text-white md:text-4xl">From your doorstep to the recycling plant in 5 steps</h2>
        </motion.div>
        <ol className="relative grid gap-8 md:grid-cols-5 md:gap-4">
          <div className="absolute left-0 right-0 top-8 hidden h-0.5 bg-gradient-to-r from-accent/0 via-accent/60 to-accent/0 md:block" />
          {STEPS.map((s, i) => (
            <motion.li key={s.title} {...fadeUp} transition={{ duration: 0.45, delay: i * 0.1 }} className="relative flex gap-4 md:flex-col md:items-center md:text-center">
              <div className="relative z-10 grid h-16 w-16 shrink-0 place-items-center rounded-2xl bg-accent text-accent-content shadow-lg shadow-black/20">
                <s.icon className="h-7 w-7" />
                <span className="absolute -right-2 -top-2 grid h-6 w-6 place-items-center rounded-full bg-white text-xs font-bold text-neutral">{i + 1}</span>
              </div>
              <div>
                <h3 className="font-display text-lg font-semibold text-white md:mt-4">{s.title}</h3>
                <p className="mt-1 text-sm text-neutral-content/70">{s.text}</p>
              </div>
            </motion.li>
          ))}
        </ol>
      </div>
    </section>
  );
}

/* ------------------------- 5. RECYCLING AWARENESS ------------------------- */
const FACTS = [
  { icon: Droplets, stat: "1 tonne", text: "of recycled paper can save roughly 26,000 litres of water compared with making new paper." },
  { icon: Wind, stat: "95%", text: "less energy is needed to make aluminium from recycled cans than from raw ore." },
  { icon: TreePine, stat: "17 trees", text: "is the commonly cited number of trees saved for every tonne of paper recycled." },
];
const TIPS = [
  "Rinse bottles and containers — food residue lowers recycling quality.",
  "Flatten cardboard boxes so more fits in one pickup.",
  "Keep e-waste and batteries separate; they contain toxic materials.",
  "Compost organic waste instead of mixing it with dry recyclables.",
];

export function Awareness() {
  return (
    <section className="section">
      <div className="container-x grid items-center gap-12 lg:grid-cols-2">
        <div>
          <SectionHead
            center={false}
            eyebrow="Recycling awareness"
            title="Small sorting habits, big environmental impact"
            text="Open dumping and burning of waste pollutes our rivers and air. Separating waste at home is the single most useful thing you can do."
          />
          <ul className="space-y-3">
            {TIPS.map((t, i) => (
              <motion.li key={t} {...fadeUp} transition={{ delay: i * 0.08 }} className="flex items-start gap-3">
                <span className="mt-0.5 grid h-6 w-6 shrink-0 place-items-center rounded-full bg-accent text-accent-content">
                  <Leaf className="h-3.5 w-3.5" />
                </span>
                <span className="text-base-content/80">{t}</span>
              </motion.li>
            ))}
          </ul>
        </div>
        <div className="grid gap-4">
          {FACTS.map((f, i) => (
            <motion.div key={f.stat} {...fadeUp} transition={{ delay: i * 0.1 }} className="card-soft flex items-center gap-5 p-6">
              <div className="grid h-14 w-14 shrink-0 place-items-center rounded-2xl bg-primary/10 text-primary">
                <f.icon className="h-7 w-7" />
              </div>
              <div>
                <p className="font-display text-3xl font-semibold text-primary">{f.stat}</p>
                <p className="text-sm text-base-content/70">{f.text}</p>
              </div>
            </motion.div>
          ))}
          <p className="text-xs text-base-content/45">Figures are widely published general estimates and vary by process.</p>
        </div>
      </div>
    </section>
  );
}

/* ------------------------ 6a. LIVE IMPACT (extra) ------------------------ */
export function ImpactStats() {
  const { data, loading } = useApi(() => api("/api/public/impact", { auth: false }), []);
  const items = [
    { label: "Waste collected", value: kg(data?.wasteCollected) },
    { label: "Waste recycled", value: kg(data?.wasteRecycled) },
    { label: "Completed pickups", value: data?.completedPickups },
    { label: "Registered customers", value: data?.customers },
  ];
  return (
    <section className="pb-16 md:pb-24">
      <div className="container-x">
        <motion.div {...fadeUp} className="overflow-hidden rounded-3xl bg-primary text-primary-content">
          <div className="bg-grain grid gap-8 p-8 md:grid-cols-[1.2fr_2fr] md:p-12">
            <div>
              <span className="text-xs font-semibold uppercase tracking-widest text-accent">Our impact so far</span>
              <h2 className="mt-3 font-display text-3xl font-semibold text-white">Real numbers from real pickups</h2>
              <p className="mt-2 text-sm text-primary-content/75">Calculated live from completed collection records in our database.</p>
            </div>
            <div className="grid grid-cols-2 gap-6">
              {items.map((it) => (
                <div key={it.label} className="rounded-2xl bg-white/10 p-5">
                  {loading ? <div className="skeleton h-8 w-24 bg-white/20" /> : <p className="font-display text-3xl font-semibold text-white">{it.value ?? 0}</p>}
                  <p className="mt-1 text-sm text-primary-content/75">{it.label}</p>
                </div>
              ))}
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}

/* ---------------------- 6b. FAQ + TESTIMONIAL (extra) ---------------------- */
const FAQS = [
  ["How is the final collection fee calculated?", "Final fee = Σ (actual collected weight × the price per kg saved when you made the request). Later price changes never affect an existing request."],
  ["Can I cancel a request?", "Yes — while it is Requested, Approved or Scheduled. Once collection starts it can no longer be cancelled directly."],
  ["Which areas do you serve?", "Only active service areas managed by our admin can be selected in the request form. We are expanding regularly."],
  ["How do I pay?", "After collection the operator confirms the final fee. You then pay securely by card through Stripe from your dashboard."],
  ["What happens to my waste?", "The operator sorts it into recyclable and non-recyclable parts and sends recyclables to partner recycling centers. You can see the breakdown."],
];

export function FaqSection() {
  const [open, setOpen] = useState(0);
  const pickupHref = usePickupHref();
  return (
    <section className="section bg-base-200/60">
      <div className="container-x grid gap-12 lg:grid-cols-[1fr_1.3fr]">
        <div>
          <SectionHead center={false} eyebrow="FAQ" title="Questions people ask before their first pickup" />
          <motion.figure {...fadeUp} className="card-soft p-6">
            <Quote className="h-8 w-8 text-accent" />
            <blockquote className="mt-3 text-base-content/80">
              “I finally know where my old phones and bottles end up. The weight-based bill felt fair and the recycling summary is a nice touch.”
            </blockquote>
            <figcaption className="mt-4 text-sm font-semibold">
              Early user <span className="font-normal text-base-content/55">· Dhanmondi, Dhaka</span>
            </figcaption>
          </motion.figure>
          <Link href={pickupHref} className="btn btn-primary mt-6">
            Book your first pickup
          </Link>
        </div>
        <div className="space-y-3">
          {FAQS.map(([q, a], i) => (
            <motion.div key={q} {...fadeUp} transition={{ delay: i * 0.05 }} className="card-soft overflow-hidden">
              <button className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left font-semibold" onClick={() => setOpen(open === i ? -1 : i)} aria-expanded={open === i}>
                {q}
                <ChevronDown className={`h-5 w-5 shrink-0 transition ${open === i ? "rotate-180 text-primary" : ""}`} />
              </button>
              <motion.div initial={false} animate={{ height: open === i ? "auto" : 0, opacity: open === i ? 1 : 0 }} className="overflow-hidden">
                <p className="px-5 pb-5 text-sm leading-relaxed text-base-content/70">{a}</p>
              </motion.div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
}
