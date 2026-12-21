"use client";
import Link from "next/link";
import { use, useState } from "react";
import toast from "react-hot-toast";
import { ArrowLeft, CalendarCheck, Scale, BadgeCheck, Recycle } from "lucide-react";
import { api, uploadImage } from "@/lib/api";
import { useApi, Spinner, ErrorBox, StatusBadge, ImageUpload, ConfirmDialog } from "@/components/ui";
import { StatusTimeline, ItemsTable, PersonCard, PickupCard, RecyclingSummary } from "@/components/dashboard/RequestParts";
import { TIME_SLOTS, taka, kg, todayISO } from "@/lib/constants";

function StepCard({ n, title, icon: Icon, active, done, children }) {
  return (
    <div className={`card-soft p-5 ${active ? "ring-2 ring-primary/40" : ""} ${!active && !done ? "opacity-60" : ""}`}>
      <div className="mb-4 flex items-center gap-3">
        <span className={`grid h-9 w-9 place-items-center rounded-full ${done ? "bg-success text-white" : active ? "bg-primary text-white" : "bg-base-300"}`}>
          <Icon className="h-4 w-4" />
        </span>
        <div>
          <p className="text-xs text-base-content/50">Step {n}</p>
          <h3 className="font-semibold">{title}</h3>
        </div>
        {done && <span className="badge badge-success badge-sm ml-auto">Done</span>}
      </div>
      {children}
    </div>
  );
}

export default function OperatorRequestDetails({ params }) {
  const { id } = use(params);
  const { data, loading, error, reload, setData } = useApi(() => api(`/api/operator/requests/${id}`), [id]);
  const [schedule, setSchedule] = useState({ date: "", timeSlot: "" });
  const [weights, setWeights] = useState({});
  const [collection, setCollection] = useState({ collectionDate: todayISO(), proofImage: "", notes: "" });
  const [busy, setBusy] = useState("");
  const [confirmFee, setConfirmFee] = useState(false);
  const [errs, setErrs] = useState({});

  if (loading) return <Spinner label="Loading request..." />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const r = data.request;
  const order = ["APPROVED", "SCHEDULED", "COLLECTED", "AWAITING_PAYMENT", "PAID", "COMPLETED"];
  const at = order.indexOf(r.status);

  async function run(key, fn, msg) {
    setBusy(key);
    try {
      const res = await fn();
      setData({ request: res.request });
      toast.success(msg || res.message);
      return true;
    } catch (e) {
      toast.error(e.message);
      return false;
    } finally {
      setBusy("");
    }
  }

  function saveSchedule(e) {
    e.preventDefault();
    const s = {
      date: schedule.date || (r.schedule?.date || r.pickup.preferredDate || "").slice(0, 10),
      timeSlot: schedule.timeSlot || r.schedule?.timeSlot || r.pickup.timeSlot || "",
    };
    const ee = {};
    if (!s.date) ee.date = "Select a date";
    else if (s.date < todayISO()) ee.date = "Date cannot be in the past";
    if (!s.timeSlot) ee.timeSlot = "Select a time slot";
    setErrs(ee);
    if (Object.keys(ee).length) return;
    run("schedule", () => api(`/api/operator/requests/${id}/schedule`, { method: "PATCH", body: s }));
  }

  function saveCollection(e) {
    e.preventDefault();
    const ee = {};
    const items = r.items.map((it) => {
      const v = weights[it._id];
      if (v === undefined || v === "" || Number(v) < 0) ee[it._id] = "Enter the actual weight (0 or more)";
      return { itemId: it._id, actualWeight: Number(v) };
    });
    if (!Object.keys(ee).length && items.reduce((s, i) => s + i.actualWeight, 0) <= 0) ee._total = "Total weight must be greater than 0";
    if (!collection.collectionDate) ee.collectionDate = "Select the collection date";
    else if (collection.collectionDate > todayISO()) ee.collectionDate = "Cannot be in the future";
    setErrs(ee);
    if (Object.keys(ee).length) return;
    run("collect", () => api(`/api/operator/requests/${id}/collect`, { method: "PATCH", body: { items, ...collection } }));
  }

  async function doConfirmFee() {
    const ok = await run("fee", () => api(`/api/operator/requests/${id}/confirm-fee`, { method: "PATCH" }));
    if (ok) setConfirmFee(false);
  }

  const previewFee = r.items.reduce((s, it) => s + (Number(weights[it._id]) || 0) * it.unitPrice, 0);

  return (
    <div className="space-y-6">
      <div>
        <Link href="/operator/requests" className="btn btn-ghost btn-sm mb-2 gap-1 px-0">
          <ArrowLeft className="h-4 w-4" /> Assigned requests
        </Link>
        <h1 className="font-display text-2xl font-semibold md:text-3xl">
          Request <span className="font-mono text-primary">{r.requestNo}</span>
        </h1>
        <div className="mt-2 flex flex-wrap items-center gap-2 text-sm">
          <StatusBadge status={r.status} /> <StatusBadge status={r.paymentStatus} />
        </div>
      </div>

      {/* Step 1: info */}
      <div className="grid gap-6 lg:grid-cols-3">
        <PersonCard title="Customer" person={r.customer} />
        <div className="lg:col-span-2">
          <PickupCard request={r} />
        </div>
      </div>
      <ItemsTable request={r} />

      {["REJECTED", "CANCELLED"].includes(r.status) ? (
        <div className="alert alert-warning alert-soft">This request was {r.status.toLowerCase()} — no further action needed.</div>
      ) : (
        <div className="grid gap-6 xl:grid-cols-3">
          {/* Step 2: schedule */}
          <StepCard n={2} title="Confirm pickup schedule" icon={CalendarCheck} active={r.status === "APPROVED" || r.status === "SCHEDULED"} done={at >= 1}>
            {at <= 1 ? (
              <form onSubmit={saveSchedule} className="space-y-3">
                <div>
                  <label className="field-label">Confirmed date *</label>
                  <input
                    type="date"
                    min={todayISO()}
                    className={`input input-bordered w-full ${errs.date ? "input-error" : ""}`}
                    defaultValue={r.schedule?.date?.slice(0, 10) || r.pickup.preferredDate?.slice(0, 10)}
                    onChange={(e) => setSchedule({ ...schedule, date: e.target.value })}
                  />
                  {errs.date && <p className="field-error">{errs.date}</p>}
                </div>
                <div>
                  <label className="field-label">Time slot *</label>
                  <select className={`select select-bordered w-full ${errs.timeSlot ? "select-error" : ""}`} defaultValue={r.schedule?.timeSlot || r.pickup.timeSlot} onChange={(e) => setSchedule({ ...schedule, timeSlot: e.target.value })}>
                    <option value="">Select</option>
                    {TIME_SLOTS.map((t) => (
                      <option key={t}>{t}</option>
                    ))}
                  </select>
                  {errs.timeSlot && <p className="field-error">{errs.timeSlot}</p>}
                </div>
                <button className="btn btn-primary btn-sm w-full" disabled={busy === "schedule"}>
                  {busy === "schedule" && <span className="loading loading-spinner loading-xs" />}
                  {r.status === "SCHEDULED" ? "Update schedule" : "Save schedule"}
                </button>
              </form>
            ) : (
              <p className="text-sm text-base-content/60">Schedule confirmed.</p>
            )}
          </StepCard>

          {/* Step 3: collect */}
          <StepCard n={3} title="Record waste collection" icon={Scale} active={r.status === "SCHEDULED"} done={at >= 2}>
            {r.status === "SCHEDULED" ? (
              <form onSubmit={saveCollection} className="space-y-3">
                {r.items.map((it) => (
                  <div key={it._id}>
                    <label className="field-label">
                      {it.name} — actual kg * <span className="text-xs text-base-content/45">(est. {kg(it.estimatedWeight)})</span>
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.01"
                      className={`input input-bordered input-sm w-full ${errs[it._id] ? "input-error" : ""}`}
                      value={weights[it._id] ?? ""}
                      onChange={(e) => setWeights({ ...weights, [it._id]: e.target.value })}
                    />
                    {errs[it._id] && <p className="field-error">{errs[it._id]}</p>}
                  </div>
                ))}
                {errs._total && <p className="field-error">{errs._total}</p>}
                <div>
                  <label className="field-label">Collection date *</label>
                  <input
                    type="date"
                    max={todayISO()}
                    className={`input input-bordered input-sm w-full ${errs.collectionDate ? "input-error" : ""}`}
                    value={collection.collectionDate}
                    onChange={(e) => setCollection({ ...collection, collectionDate: e.target.value })}
                  />
                  {errs.collectionDate && <p className="field-error">{errs.collectionDate}</p>}
                </div>
                <ImageUpload label="Collection proof" value={collection.proofImage} onChange={(proofImage) => setCollection({ ...collection, proofImage })} onUpload={(f) => uploadImage(f, "collection-proof")} />
                <textarea className="textarea textarea-bordered textarea-sm w-full" placeholder="Collection notes (optional)" maxLength={500} value={collection.notes} onChange={(e) => setCollection({ ...collection, notes: e.target.value })} />
                <p className="text-xs text-base-content/55">
                  Fee preview: <b>{taka(previewFee)}</b> (calculated by the server with saved prices)
                </p>
                <button className="btn btn-primary btn-sm w-full" disabled={busy === "collect"}>
                  {busy === "collect" && <span className="loading loading-spinner loading-xs" />} Save collection
                </button>
              </form>
            ) : (
              <p className="text-sm text-base-content/60">{at >= 2 ? "Actual weights recorded." : "Available after the schedule is confirmed."}</p>
            )}
          </StepCard>

          {/* Step 4: fee */}
          <StepCard n={4} title="Confirm final fee" icon={BadgeCheck} active={r.status === "COLLECTED"} done={at >= 3}>
            {r.status === "COLLECTED" ? (
              <div className="space-y-3 text-sm">
                {r.items.map((it) => (
                  <p key={it._id} className="flex justify-between">
                    <span>
                      {it.name}: {kg(it.actualWeight)} × {taka(it.unitPrice)}
                    </span>
                    <span>{taka(it.subtotal)}</span>
                  </p>
                ))}
                <p className="flex justify-between border-t border-base-300 pt-2 text-base font-bold">
                  <span>Final fee</span>
                  <span className="text-primary">{taka(r.finalFee)}</span>
                </p>
                <p className="text-xs text-base-content/55">Calculated on the server. Unit prices cannot be changed.</p>
                <button className="btn btn-primary btn-sm w-full" onClick={() => setConfirmFee(true)}>
                  Confirm & send to customer
                </button>
              </div>
            ) : at >= 3 ? (
              <p className="text-sm">
                Final fee <b className="text-primary">{taka(r.finalFee)}</b> sent to customer.{" "}
                {r.status === "AWAITING_PAYMENT" && <span className="text-base-content/60">Waiting for payment...</span>}
              </p>
            ) : (
              <p className="text-sm text-base-content/60">Available after collection.</p>
            )}
          </StepCard>
        </div>
      )}

      {["PAID", "COMPLETED"].includes(r.status) && (
        <div className="card-soft p-5">
          <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
            <h3 className="flex items-center gap-2 font-semibold">
              <Recycle className="h-5 w-5 text-primary" /> Sorting & recycling
            </h3>
            {r.status === "PAID" && (
              <Link href="/operator/recycling" className="btn btn-primary btn-sm">
                Record recycling
              </Link>
            )}
          </div>
          <RecyclingSummary request={r} />
        </div>
      )}

      <StatusTimeline request={r} />

      <ConfirmDialog
        open={confirmFee}
        onClose={() => setConfirmFee(false)}
        onConfirm={doConfirmFee}
        loading={busy === "fee"}
        danger={false}
        title="Confirm final fee?"
        confirmText="Confirm fee"
        text={`The customer will be asked to pay ${taka(r.finalFee)}. Status will change to AWAITING_PAYMENT.`}
      />
    </div>
  );
}
