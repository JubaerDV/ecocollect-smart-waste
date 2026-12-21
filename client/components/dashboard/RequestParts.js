"use client";
import { Check, X as XIcon, Circle } from "lucide-react";
import { NORMAL_FLOW, STATUS_META, taka, kg, fmtDate } from "@/lib/constants";
import { StatusBadge } from "@/components/ui";

/** Horizontal progress stepper + detailed event list */
export function StatusTimeline({ request }) {
  const terminal = ["REJECTED", "CANCELLED"].includes(request.status);
  const currentIdx = NORMAL_FLOW.indexOf(request.status);
  // for rejected / cancelled: how far did it get?
  const reached = terminal ? Math.max(...(request.timeline || []).map((t) => NORMAL_FLOW.indexOf(t.status)), 0) : currentIdx;

  return (
    <div className="card-soft p-5">
      <h3 className="mb-4 font-semibold">Progress</h3>
      <ul className="steps steps-vertical w-full sm:steps-horizontal">
        {NORMAL_FLOW.map((s, i) => (
          <li key={s} data-content={i <= reached ? "✓" : i + 1} className={`step text-xs ${i <= reached ? "step-primary" : ""}`}>
            {STATUS_META[s].label}
          </li>
        ))}
      </ul>
      {terminal && (
        <div className={`alert mt-4 ${request.status === "REJECTED" ? "alert-error" : "alert-warning"} alert-soft`}>
          <XIcon className="h-5 w-5" />
          <div>
            <p className="font-semibold">Request {request.status.toLowerCase()}</p>
            <p className="text-sm">{request.rejectionReason || request.cancelReason}</p>
          </div>
        </div>
      )}
      <ol className="mt-6 space-y-4 border-l-2 border-base-300 pl-5">
        {[...(request.timeline || [])].reverse().map((t, i) => (
          <li key={i} className="relative">
            <span className={`absolute -left-[27px] top-0.5 grid h-4 w-4 place-items-center rounded-full ${i === 0 ? "bg-primary" : "bg-base-300"}`}>
              {i === 0 ? <Check className="h-3 w-3 text-white" /> : <Circle className="h-2 w-2" />}
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={t.status} />
              <span className="text-xs text-base-content/50">{fmtDate(t.at, true)}</span>
            </div>
            <p className="mt-1 text-sm">{t.note}</p>
            {t.by && <p className="text-xs text-base-content/50">by {t.by}</p>}
          </li>
        ))}
      </ol>
    </div>
  );
}

/** waste items table with estimated / actual / fee */
export function ItemsTable({ request }) {
  const showActual = request.items.some((i) => i.actualWeight !== null && i.actualWeight !== undefined);
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Category</th>
            <th className="text-right">Unit price</th>
            <th className="text-right">Estimated</th>
            <th className="text-right">Actual</th>
            <th className="text-right">Subtotal</th>
          </tr>
        </thead>
        <tbody>
          {request.items.map((it) => (
            <tr key={it._id}>
              <td>
                <div className="flex items-center gap-3">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={it.wasteImage || it.image} alt="" className="h-10 w-10 rounded-lg object-cover" />
                  <div>
                    <p className="font-medium">{it.name}</p>
                    {it.description && <p className="max-w-56 truncate text-xs text-base-content/55">{it.description}</p>}
                  </div>
                </div>
              </td>
              <td className="text-right">{taka(it.unitPrice)}/kg</td>
              <td className="text-right">{kg(it.estimatedWeight)}</td>
              <td className="text-right font-medium">{showActual ? kg(it.actualWeight) : "—"}</td>
              <td className="text-right">{showActual ? taka(it.subtotal ?? it.actualWeight * it.unitPrice) : taka(it.estimatedWeight * it.unitPrice)}</td>
            </tr>
          ))}
        </tbody>
        <tfoot>
          <tr>
            <td colSpan={4} className="text-right">
              Estimated fee
            </td>
            <td className="text-right">{taka(request.estimatedFee)}</td>
          </tr>
          <tr>
            <td colSpan={4} className="text-right text-base-content">
              Final fee
            </td>
            <td className="text-right text-base font-bold text-primary">{taka(request.finalFee)}</td>
          </tr>
        </tfoot>
      </table>
    </div>
  );
}

/** recycling summary (visible after processing) */
export function RecyclingSummary({ request }) {
  const processed = request.items.filter((i) => i.processingStatus === "PROCESSED");
  if (!["PAID", "COMPLETED"].includes(request.status)) {
    return <p className="text-sm text-base-content/55">Recycling details will appear after payment, when the operator sorts the collected waste.</p>;
  }
  const total = request.items.reduce((s, i) => s + (i.actualWeight || 0), 0);
  const rec = processed.reduce((s, i) => s + (i.recyclableWeight || 0), 0);
  const rate = total ? Math.round((rec / total) * 100) : 0;
  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-6">
        <div className="radial-progress text-primary" style={{ "--value": rate, "--size": "5rem", "--thickness": "8px" }} role="progressbar">
          {rate}%
        </div>
        <div className="text-sm">
          <p>
            <span className="font-semibold">{kg(rec)}</span> recycled out of {kg(total)}
          </p>
          <p className="text-base-content/55">
            {processed.length} of {request.items.length} categories processed
          </p>
        </div>
      </div>
      <div className="table-wrap">
        <table className="table table-sm">
          <thead>
            <tr>
              <th>Category</th>
              <th className="text-right">Collected</th>
              <th className="text-right">Recyclable</th>
              <th className="text-right">Non-recyclable</th>
              <th>Center</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            {request.items.map((i) => (
              <tr key={i._id}>
                <td className="font-medium">{i.name}</td>
                <td className="text-right">{kg(i.actualWeight)}</td>
                <td className="text-right text-success">{kg(i.recyclableWeight)}</td>
                <td className="text-right">{kg(i.nonRecyclableWeight)}</td>
                <td>{i.recyclingCenterName || "—"}</td>
                <td>
                  <StatusBadge status={i.processingStatus} />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function PersonCard({ title, person, empty = "Not assigned yet" }) {
  return (
    <div className="card-soft p-5">
      <h3 className="mb-3 font-semibold">{title}</h3>
      {person?.name ? (
        <div className="space-y-1 text-sm">
          <p className="font-medium">{person.name}</p>
          {person.email && <p className="text-base-content/65">{person.email}</p>}
          {person.phone && (
            <a href={`tel:${person.phone}`} className="link link-primary">
              {person.phone}
            </a>
          )}
        </div>
      ) : (
        <p className="text-sm text-base-content/55">{empty}</p>
      )}
    </div>
  );
}

export function PickupCard({ request }) {
  return (
    <div className="card-soft p-5">
      <h3 className="mb-3 font-semibold">Pickup information</h3>
      <dl className="space-y-2 text-sm">
        <div>
          <dt className="text-base-content/55">Address</dt>
          <dd className="font-medium">
            {request.pickup.address}, {request.pickup.areaName}, {request.pickup.city}
          </dd>
        </div>
        <div className="grid grid-cols-2 gap-2">
          <div>
            <dt className="text-base-content/55">Preferred</dt>
            <dd className="font-medium">
              {fmtDate(request.pickup.preferredDate)}
              <br />
              <span className="text-xs font-normal">{request.pickup.timeSlot}</span>
            </dd>
          </div>
          <div>
            <dt className="text-base-content/55">Confirmed schedule</dt>
            <dd className="font-medium">
              {request.schedule?.date ? (
                <>
                  {fmtDate(request.schedule.date)}
                  <br />
                  <span className="text-xs font-normal">{request.schedule.timeSlot}</span>
                </>
              ) : (
                "Not scheduled yet"
              )}
            </dd>
          </div>
        </div>
        {request.pickup.instructions && (
          <div>
            <dt className="text-base-content/55">Instructions</dt>
            <dd>{request.pickup.instructions}</dd>
          </div>
        )}
        {request.collectionInfo?.date && (
          <div className="rounded-xl bg-base-200 p-3">
            <dt className="text-base-content/55">Collected on</dt>
            <dd className="font-medium">{fmtDate(request.collectionInfo.date)}</dd>
            {request.collectionInfo.notes && <dd className="mt-1 text-xs">Notes: {request.collectionInfo.notes}</dd>}
            {request.collectionInfo.proofImage && (
              <a href={request.collectionInfo.proofImage} target="_blank" rel="noreferrer" className="link link-primary text-xs">
                View collection proof
              </a>
            )}
          </div>
        )}
      </dl>
    </div>
  );
}

export function PaymentsList({ payments }) {
  if (!payments?.length) return <p className="text-sm text-base-content/55">No payment attempts yet.</p>;
  return (
    <div className="table-wrap">
      <table className="table table-sm">
        <thead>
          <tr>
            <th>Date</th>
            <th>Transaction ID</th>
            <th className="text-right">Amount</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          {payments.map((p) => (
            <tr key={p._id}>
              <td>{fmtDate(p.paidAt || p.createdAt, true)}</td>
              <td className="max-w-40 truncate font-mono text-xs">{p.transactionId || "—"}</td>
              <td className="text-right">{taka(p.amount)}</td>
              <td>
                <StatusBadge status={p.status} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
