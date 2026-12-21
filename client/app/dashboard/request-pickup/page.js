"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import toast from "react-hot-toast";
import { Check, ArrowLeft, ArrowRight, Send, PartyPopper, MapPin, CalendarDays } from "lucide-react";
import { api, uploadImage } from "@/lib/api";
import { useApi, PageHeader, CardGridSkeleton, EmptyState, ImageUpload, ErrorBox } from "@/components/ui";
import { TIME_SLOTS, taka, kg, fmtDate, todayISO } from "@/lib/constants";

const STEPS = ["Categories", "Quantity", "Pickup info", "Review", "Submit"];

export default function RequestPickupPage() {
  const cats = useApi(() => api("/api/public/categories", { auth: false }), []);
  const areas = useApi(() => api("/api/public/areas", { auth: false }), []);

  const [step, setStep] = useState(0);
  const [selected, setSelected] = useState({}); // categoryId -> { estimatedWeight, description, wasteImage }
  const [pickup, setPickup] = useState({ address: "", areaId: "", preferredDate: "", timeSlot: "", instructions: "" });
  const [errors, setErrors] = useState({});
  const [submitting, setSubmitting] = useState(false);
  const [created, setCreated] = useState(null);

  const catList = cats.data || [];
  const chosen = useMemo(() => catList.filter((c) => selected[c._id]), [catList, selected]);
  const area = (areas.data || []).find((a) => a._id === pickup.areaId);
  const estimate = chosen.reduce((s, c) => s + (Number(selected[c._id].estimatedWeight) || 0) * c.pricePerKg, 0);

  function toggle(c) {
    setSelected((s) => {
      const n = { ...s };
      if (n[c._id]) delete n[c._id];
      else n[c._id] = { estimatedWeight: "", description: "", wasteImage: "" };
      return n;
    });
  }
  const setItem = (id, patch) => setSelected((s) => ({ ...s, [id]: { ...s[id], ...patch } }));

  function validate(i) {
    const e = {};
    if (i === 0 && chosen.length === 0) e.categories = "Select at least one waste category";
    if (i === 1) {
      chosen.forEach((c) => {
        const w = Number(selected[c._id].estimatedWeight);
        if (!w || w <= 0) e[`w_${c._id}`] = "Enter a weight greater than 0";
        else if (w > 5000) e[`w_${c._id}`] = "Maximum 5000 kg";
      });
    }
    if (i === 2) {
      if (pickup.address.trim().length < 5) e.address = "Enter the full pickup address";
      if (!pickup.areaId) e.areaId = "Select a service area";
      if (!pickup.preferredDate) e.preferredDate = "Select a pickup date";
      else if (pickup.preferredDate < todayISO()) e.preferredDate = "Date cannot be in the past";
      if (!pickup.timeSlot) e.timeSlot = "Select a time slot";
    }
    setErrors(e);
    return Object.keys(e).length === 0;
  }

  const next = () => validate(step) && setStep((s) => Math.min(s + 1, 3));
  const back = () => setStep((s) => Math.max(s - 1, 0));

  async function submit() {
    if (![0, 1, 2].every((i) => validate(i))) return toast.error("Please fix the highlighted fields");
    setSubmitting(true);
    try {
      const body = {
        items: chosen.map((c) => ({
          categoryId: c._id,
          estimatedWeight: Number(selected[c._id].estimatedWeight),
          description: selected[c._id].description,
          wasteImage: selected[c._id].wasteImage,
        })),
        pickup: { ...pickup, preferredDate: pickup.preferredDate },
      };
      const res = await api("/api/customer/requests", { method: "POST", body });
      setCreated(res.request);
      setStep(4);
      toast.success("Request submitted!");
    } catch (err) {
      toast.error(err.message);
    } finally {
      setSubmitting(false);
    }
  }

  if (cats.loading || areas.loading) return <CardGridSkeleton count={6} />;

  return (
    <div className="mx-auto max-w-5xl">
      <PageHeader title="Request waste collection" subtitle="Fill in 4 quick steps. Your estimated fee is calculated with the current price per kg." />
      <ErrorBox error={cats.error || areas.error} />

      <ul className="steps mb-8 w-full text-xs">
        {STEPS.map((s, i) => (
          <li key={s} className={`step ${i <= step ? "step-primary" : ""}`}>
            {s}
          </li>
        ))}
      </ul>

      <AnimatePresence mode="wait">
        <motion.div key={step} initial={{ opacity: 0, x: 20 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -20 }} transition={{ duration: 0.2 }}>
          {/* STEP 1 */}
          {step === 0 && (
            <section>
              <h2 className="mb-1 font-semibold">Step 1 · Select waste categories</h2>
              <p className="mb-4 text-sm text-base-content/60">You can select more than one category in a single request.</p>
              {errors.categories && <p className="field-error mb-3">{errors.categories}</p>}
              {catList.length === 0 ? (
                <EmptyState title="No active categories" text="Please try again later." />
              ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {catList.map((c) => {
                    const on = !!selected[c._id];
                    return (
                      <button
                        type="button"
                        key={c._id}
                        onClick={() => toggle(c)}
                        className={`card-soft relative flex items-center gap-4 p-4 text-left transition ${on ? "border-primary ring-2 ring-primary/30" : "hover:border-primary/40"}`}
                        aria-pressed={on}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={c.image} alt="" className="h-16 w-16 rounded-xl object-cover" />
                        <div className="min-w-0 flex-1">
                          <p className="font-semibold">{c.name}</p>
                          <p className="text-sm text-primary">{taka(c.pricePerKg)}/kg</p>
                          <p className="truncate text-xs text-base-content/55">{(c.examples || []).join(", ")}</p>
                        </div>
                        <span className={`grid h-6 w-6 place-items-center rounded-full border-2 ${on ? "border-primary bg-primary text-white" : "border-base-300"}`}>
                          {on && <Check className="h-4 w-4" />}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>
          )}

          {/* STEP 2 */}
          {step === 1 && (
            <section className="space-y-4">
              <div>
                <h2 className="font-semibold">Step 2 · Estimated waste quantity</h2>
                <p className="text-sm text-base-content/60">The estimate is only for planning. The operator records the actual weight during collection.</p>
              </div>
              {chosen.map((c) => (
                <div key={c._id} className="card-soft grid gap-4 p-5 md:grid-cols-[1fr_1.4fr_auto]">
                  <div>
                    <p className="font-semibold">{c.name}</p>
                    <p className="text-xs text-base-content/55">{taka(c.pricePerKg)} per kg</p>
                    <label className="field-label mt-3">Estimated weight (kg) *</label>
                    <input
                      type="number"
                      min="0.1"
                      step="0.1"
                      className={`input input-bordered w-full ${errors[`w_${c._id}`] ? "input-error" : ""}`}
                      value={selected[c._id].estimatedWeight}
                      onChange={(e) => setItem(c._id, { estimatedWeight: e.target.value })}
                      placeholder="e.g. 5"
                    />
                    {errors[`w_${c._id}`] && <p className="field-error">{errors[`w_${c._id}`]}</p>}
                  </div>
                  <div>
                    <label className="field-label">Description (optional)</label>
                    <textarea
                      className="textarea textarea-bordered h-24 w-full"
                      maxLength={300}
                      value={selected[c._id].description}
                      onChange={(e) => setItem(c._id, { description: e.target.value })}
                      placeholder="e.g. 2 bags of bottles, already rinsed"
                    />
                  </div>
                  <ImageUpload label="Waste image" value={selected[c._id].wasteImage} onChange={(url) => setItem(c._id, { wasteImage: url })} onUpload={(f) => uploadImage(f, "waste")} />
                </div>
              ))}
              <p className="text-right text-sm">
                Running estimate: <span className="font-semibold text-primary">{taka(estimate)}</span>
              </p>
            </section>
          )}

          {/* STEP 3 */}
          {step === 2 && (
            <section className="card-soft space-y-4 p-6">
              <h2 className="font-semibold">Step 3 · Pickup information</h2>
              <div>
                <label className="field-label">Pickup address *</label>
                <input
                  className={`input input-bordered w-full ${errors.address ? "input-error" : ""}`}
                  value={pickup.address}
                  onChange={(e) => setPickup({ ...pickup, address: e.target.value })}
                  placeholder="House, road, block"
                  maxLength={250}
                />
                {errors.address && <p className="field-error">{errors.address}</p>}
              </div>
              <div className="grid gap-4 md:grid-cols-3">
                <div>
                  <label className="field-label">City / Area *</label>
                  <select className={`select select-bordered w-full ${errors.areaId ? "select-error" : ""}`} value={pickup.areaId} onChange={(e) => setPickup({ ...pickup, areaId: e.target.value })}>
                    <option value="">Select service area</option>
                    {(areas.data || []).map((a) => (
                      <option key={a._id} value={a._id}>
                        {a.name} — {a.city}
                      </option>
                    ))}
                  </select>
                  {errors.areaId && <p className="field-error">{errors.areaId}</p>}
                </div>
                <div>
                  <label className="field-label">Preferred pickup date *</label>
                  <input
                    type="date"
                    min={todayISO()}
                    className={`input input-bordered w-full ${errors.preferredDate ? "input-error" : ""}`}
                    value={pickup.preferredDate}
                    onChange={(e) => setPickup({ ...pickup, preferredDate: e.target.value })}
                  />
                  {errors.preferredDate && <p className="field-error">{errors.preferredDate}</p>}
                </div>
                <div>
                  <label className="field-label">Preferred time slot *</label>
                  <select className={`select select-bordered w-full ${errors.timeSlot ? "select-error" : ""}`} value={pickup.timeSlot} onChange={(e) => setPickup({ ...pickup, timeSlot: e.target.value })}>
                    <option value="">Select a slot</option>
                    {TIME_SLOTS.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                  {errors.timeSlot && <p className="field-error">{errors.timeSlot}</p>}
                </div>
              </div>
              <div>
                <label className="field-label">Additional instructions (optional)</label>
                <textarea
                  className="textarea textarea-bordered w-full"
                  maxLength={500}
                  value={pickup.instructions}
                  onChange={(e) => setPickup({ ...pickup, instructions: e.target.value })}
                  placeholder="e.g. Call before coming, 3rd floor, no lift"
                />
              </div>
            </section>
          )}

          {/* STEP 4 */}
          {step === 3 && (
            <section className="space-y-4">
              <h2 className="font-semibold">Step 4 · Review your request</h2>
              <div className="table-wrap">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Category</th>
                      <th className="text-right">Estimated qty</th>
                      <th className="text-right">Unit price</th>
                      <th className="text-right">Estimated fee</th>
                    </tr>
                  </thead>
                  <tbody>
                    {chosen.map((c) => (
                      <tr key={c._id}>
                        <td className="font-medium">{c.name}</td>
                        <td className="text-right">{kg(selected[c._id].estimatedWeight)}</td>
                        <td className="text-right">{taka(c.pricePerKg)}/kg</td>
                        <td className="text-right">{taka(Number(selected[c._id].estimatedWeight) * c.pricePerKg)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr>
                      <td colSpan={3} className="text-right text-base-content">
                        Estimated collection fee
                      </td>
                      <td className="text-right text-lg font-bold text-primary">{taka(estimate)}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
              <div className="grid gap-4 md:grid-cols-2">
                <div className="card-soft flex gap-3 p-5">
                  <MapPin className="h-5 w-5 shrink-0 text-primary" />
                  <div className="text-sm">
                    <p className="font-semibold">Pickup address</p>
                    <p>
                      {pickup.address}, {area?.name}, {area?.city}
                    </p>
                    {pickup.instructions && <p className="mt-1 text-base-content/60">Note: {pickup.instructions}</p>}
                  </div>
                </div>
                <div className="card-soft flex gap-3 p-5">
                  <CalendarDays className="h-5 w-5 shrink-0 text-primary" />
                  <div className="text-sm">
                    <p className="font-semibold">Preferred date & time</p>
                    <p>
                      {fmtDate(pickup.preferredDate)} · {pickup.timeSlot}
                    </p>
                  </div>
                </div>
              </div>
              <p className="text-xs text-base-content/55">
                The final fee will be calculated from the actual weight × the unit prices shown above (prices are locked into your request).
              </p>
            </section>
          )}

          {/* STEP 5 */}
          {step === 4 && created && (
            <section className="card-soft mx-auto max-w-xl p-8 text-center">
              <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-success/15 text-success">
                <PartyPopper className="h-8 w-8" />
              </div>
              <h2 className="mt-4 font-display text-2xl font-semibold">Request submitted!</h2>
              <p className="mt-2 text-base-content/70">
                Your request number is <span className="font-mono font-bold text-primary">{created.requestNo}</span>. Status: <b>REQUESTED</b> · Payment: <b>UNPAID</b>.
              </p>
              <p className="mt-1 text-sm text-base-content/60">The admin will review it and assign an operator. You will get a notification.</p>
              <div className="mt-6 flex flex-wrap justify-center gap-3">
                <Link href={`/dashboard/requests/${created._id}`} className="btn btn-primary">
                  View request
                </Link>
                <button
                  className="btn btn-ghost"
                  onClick={() => {
                    setSelected({});
                    setPickup({ address: "", areaId: "", preferredDate: "", timeSlot: "", instructions: "" });
                    setCreated(null);
                    setStep(0);
                  }}
                >
                  New request
                </button>
              </div>
            </section>
          )}
        </motion.div>
      </AnimatePresence>

      {step < 4 && (
        <div className="mt-8 flex items-center justify-between">
          <button className="btn btn-ghost gap-2" onClick={back} disabled={step === 0 || submitting}>
            <ArrowLeft className="h-4 w-4" /> Back
          </button>
          {step < 3 ? (
            <button className="btn btn-primary gap-2" onClick={next}>
              Next <ArrowRight className="h-4 w-4" />
            </button>
          ) : (
            <button className="btn btn-primary gap-2" onClick={submit} disabled={submitting}>
              {submitting ? <span className="loading loading-spinner loading-sm" /> : <Send className="h-4 w-4" />} Submit request
            </button>
          )}
        </div>
      )}
    </div>
  );
}
