"use client";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { motion } from "framer-motion";
import { Check, Truck, Info } from "lucide-react";
import { api } from "@/lib/api";
import { useApi, CardGridSkeleton, EmptyState, SearchInput } from "@/components/ui";
import { CategoryDetailsModal } from "@/components/CategoryCard";
import { usePickupHref } from "@/components/home/Sections";
import { taka } from "@/lib/constants";

export default function CategoriesContent() {
  const params = useSearchParams();
  const pickupHref = usePickupHref();
  const { data, loading, error } = useApi(() => api("/api/public/categories", { auth: false }), []);
  const [selected, setSelected] = useState(null);
  const [q, setQ] = useState("");
  const [sort, setSort] = useState("name");

  // open modal from footer link ?c=slug
  useEffect(() => {
    const slug = params.get("c");
    if (slug && data) setSelected(data.find((c) => c.slug === slug) || null);
  }, [params, data]);

  const list = useMemo(() => {
    let l = (data || []).filter((c) => (c.name + " " + (c.examples || []).join(" ")).toLowerCase().includes(q.toLowerCase()));
    if (sort === "low") l = [...l].sort((a, b) => a.pricePerKg - b.pricePerKg);
    if (sort === "high") l = [...l].sort((a, b) => b.pricePerKg - a.pricePerKg);
    return l;
  }, [data, q, sort]);

  return (
    <>
      <div className="mb-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <SearchInput value={q} onChange={setQ} placeholder="Search e.g. bottle, phone..." />
        <select className="select select-bordered w-full sm:w-52" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort categories">
          <option value="name">Sort: Name</option>
          <option value="low">Price: Low to high</option>
          <option value="high">Price: High to low</option>
        </select>
      </div>

      {loading ? (
        <CardGridSkeleton />
      ) : error ? (
        <EmptyState title="Could not load categories" text={error.message} />
      ) : !list.length ? (
        <EmptyState title="No categories found" text={q ? "Try another search word." : "No active categories yet."} />
      ) : (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2 xl:grid-cols-3">
          {list.map((c, i) => (
            <motion.article
              key={c._id}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ delay: (i % 3) * 0.07 }}
              className="card-soft flex h-full flex-col overflow-hidden"
            >
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={c.image} alt={c.name} className="h-48 w-full object-cover" loading="lazy" />
              <div className="flex flex-1 flex-col p-5">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-display text-xl font-semibold text-neutral">{c.name}</h2>
                  <span className="badge badge-accent shrink-0 font-semibold">{taka(c.pricePerKg)}/kg</span>
                </div>
                <p className="mt-2 text-sm text-base-content/70">{c.description}</p>
                <p className="mt-4 text-xs font-semibold uppercase tracking-wide text-base-content/50">Accepted examples</p>
                <ul className="mt-2 flex-1 space-y-1">
                  {(c.examples || []).slice(0, 4).map((e) => (
                    <li key={e} className="flex items-center gap-2 text-sm">
                      <Check className="h-4 w-4 text-success" />
                      {e}
                    </li>
                  ))}
                </ul>
                <div className="mt-5 grid grid-cols-2 gap-2">
                  <button className="btn btn-outline btn-sm gap-1" onClick={() => setSelected(c)}>
                    <Info className="h-4 w-4" /> Details
                  </button>
                  <Link href={pickupHref} className="btn btn-primary btn-sm gap-1">
                    <Truck className="h-4 w-4" /> Request Pickup
                  </Link>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      )}
      <CategoryDetailsModal category={selected} onClose={() => setSelected(null)} />
    </>
  );
}
