"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { Home, Building2, CalendarClock, ClipboardCheck, ArrowRight, Truck } from "lucide-react";
import { api } from "@/lib/api";
import { useApi, CardGridSkeleton, EmptyState } from "@/components/ui";
import { taka } from "@/lib/constants";
import { SectionHead, usePickupHref } from "@/components/home/Sections";

const MODES = [
  { icon: Home, title: "Household pickup", text: "Doorstep collection for apartments and houses — mix several categories in one request." },
  { icon: Building2, title: "Business & office pickup", text: "Shops, offices and restaurants can book bigger loads and get a recycling summary for reporting." },
  { icon: CalendarClock, title: "Scheduled time slots", text: "Pick a preferred date and 2-hour slot. The operator confirms the final schedule." },
  { icon: ClipboardCheck, title: "Sorting & recycling", text: "Collected waste is split into recyclable and non-recyclable and sent to recycling centers." },
];

export default function ServicesContent() {
  const pickupHref = usePickupHref();
  const { data, loading, error } = useApi(() => api("/api/public/categories", { auth: false }), []);

  return (
    <>
      <section className="section">
        <div className="container-x">
          <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {MODES.map((m, i) => (
              <motion.div
                key={m.title}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ delay: i * 0.08 }}
                className="card-soft h-full p-6"
              >
                <div className="grid h-12 w-12 place-items-center rounded-xl bg-accent text-accent-content">
                  <m.icon className="h-6 w-6" />
                </div>
                <h3 className="mt-4 font-display text-lg font-semibold">{m.title}</h3>
                <p className="mt-2 text-sm text-base-content/70">{m.text}</p>
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      <section className="section bg-base-200/60">
        <div className="container-x">
          <SectionHead eyebrow="Collection services" title="Available collection services" text="Loaded live from the waste categories managed by our admin team." />
          {loading ? (
            <CardGridSkeleton count={6} />
          ) : error ? (
            <EmptyState title="Could not load services" text={error.message} />
          ) : !data?.length ? (
            <EmptyState title="No services available right now" />
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {data.map((c, i) => (
                <motion.article
                  key={c._id}
                  initial={{ opacity: 0, y: 20 }}
                  whileInView={{ opacity: 1, y: 0 }}
                  viewport={{ once: true }}
                  transition={{ delay: (i % 3) * 0.08 }}
                  className="card-soft flex h-full flex-col overflow-hidden"
                >
                  <div className="flex items-center gap-4 border-b border-base-300 p-5">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={c.image} alt={c.name} className="h-16 w-16 rounded-xl object-cover" />
                    <div>
                      <h3 className="font-display text-lg font-semibold">{c.name} collection</h3>
                      <p className="text-sm font-semibold text-primary">{taka(c.pricePerKg)} / kg</p>
                    </div>
                  </div>
                  <div className="flex flex-1 flex-col p-5">
                    <p className="flex-1 text-sm text-base-content/70">{c.description}</p>
                    {c.examples?.length > 0 && (
                      <div className="mt-4 flex flex-wrap gap-1.5">
                        {c.examples.slice(0, 4).map((e) => (
                          <span key={e} className="badge badge-ghost badge-sm">
                            {e}
                          </span>
                        ))}
                      </div>
                    )}
                    <Link href={pickupHref} className="btn btn-primary btn-sm mt-5 gap-2 self-start">
                      <Truck className="h-4 w-4" /> Request Pickup
                    </Link>
                  </div>
                </motion.article>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="section">
        <div className="container-x">
          <div className="flex flex-col items-center justify-between gap-6 rounded-3xl bg-neutral p-8 text-neutral-content md:flex-row md:p-12">
            <div>
              <h2 className="font-display text-3xl font-semibold text-white">Ready to clear the clutter responsibly?</h2>
              <p className="mt-2 text-neutral-content/70">Create a free account and submit your first collection request today.</p>
            </div>
            <Link href={pickupHref} className="btn btn-accent btn-lg gap-2">
              Request Pickup <ArrowRight className="h-5 w-5" />
            </Link>
          </div>
        </div>
      </section>
    </>
  );
}
