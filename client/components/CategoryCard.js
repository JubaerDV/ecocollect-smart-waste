"use client";
import Link from "next/link";
import { motion } from "framer-motion";
import { ArrowRight, Check } from "lucide-react";
import { Modal } from "./ui";
import { taka } from "@/lib/constants";

export function CategoryCard({ category, onLearnMore, showPrice = false, index = 0 }) {
  return (
    <motion.article
      initial={{ opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, margin: "-60px" }}
      transition={{ duration: 0.45, delay: (index % 3) * 0.08 }}
      className="card-soft group flex h-full flex-col overflow-hidden"
    >
      <div className="relative h-44 overflow-hidden bg-base-200">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={category.image} alt={category.name} className="h-full w-full object-cover transition duration-500 group-hover:scale-105" loading="lazy" />
        {showPrice && <span className="badge badge-accent absolute right-3 top-3 font-semibold shadow">{taka(category.pricePerKg)}/kg</span>}
      </div>
      <div className="flex flex-1 flex-col p-5">
        <h3 className="font-display text-xl font-semibold text-neutral">{category.name}</h3>
        <p className="mt-2 line-clamp-3 flex-1 text-sm leading-relaxed text-base-content/70">{category.description}</p>
        <button onClick={() => onLearnMore?.(category)} className="mt-4 inline-flex items-center gap-1 self-start text-sm font-semibold text-primary hover:gap-2 transition-all">
          Learn more <ArrowRight className="h-4 w-4" />
        </button>
      </div>
    </motion.article>
  );
}

export function CategoryDetailsModal({ category, onClose }) {
  return (
    <Modal open={!!category} onClose={onClose} title={category?.name || ""} wide>
      {category && (
        <div className="grid gap-6 md:grid-cols-2">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={category.image} alt={category.name} className="h-56 w-full rounded-xl object-cover md:h-full" />
          <div>
            <p className="text-sm leading-relaxed text-base-content/75">{category.description}</p>
            <div className="mt-4 rounded-xl bg-primary/5 p-4">
              <p className="text-xs uppercase tracking-wide text-base-content/50">Collection price</p>
              <p className="font-display text-3xl font-semibold text-primary">
                {taka(category.pricePerKg)} <span className="text-base font-normal text-base-content/60">per kg</span>
              </p>
              <p className="mt-1 text-xs text-base-content/50">Final fee is based on the actual weight collected.</p>
            </div>
            <p className="mt-5 text-sm font-semibold">Accepted examples</p>
            {category.examples?.length ? (
              <ul className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                {category.examples.map((e) => (
                  <li key={e} className="flex items-center gap-2 text-sm text-base-content/75">
                    <Check className="h-4 w-4 text-success" /> {e}
                  </li>
                ))}
              </ul>
            ) : (
              <p className="mt-1 text-sm text-base-content/60">Ask our assistant if you are not sure.</p>
            )}
            <Link href="/dashboard/request-pickup" className="btn btn-primary mt-6 w-full">
              Request pickup for {category.name}
            </Link>
          </div>
        </div>
      )}
    </Modal>
  );
}
