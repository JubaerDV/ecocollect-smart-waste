"use client";
import Link from "next/link";
import { use, useState } from "react";
import toast from "react-hot-toast";
import { ArrowLeft, CreditCard, XCircle, RefreshCw } from "lucide-react";
import { api } from "@/lib/api";
import { useApi, Spinner, ErrorBox, StatusBadge, ConfirmDialog } from "@/components/ui";
import { StatusTimeline, ItemsTable, RecyclingSummary, PersonCard, PickupCard, PaymentsList } from "@/components/dashboard/RequestParts";
import { taka, fmtDate } from "@/lib/constants";

export default function CustomerRequestDetails({ params }) {
  const { id } = use(params);
  const { data, loading, error, reload } = useApi(() => api(`/api/customer/requests/${id}`), [id]);
  const [cancelOpen, setCancelOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [paying, setPaying] = useState(false);

  if (loading) return <Spinner label="Loading request..." />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const r = data.request;
  const canCancel = ["REQUESTED", "APPROVED", "SCHEDULED"].includes(r.status);
  const canPay = r.status === "AWAITING_PAYMENT" && r.paymentStatus !== "PAID";

  async function cancel() {
    setBusy(true);
    try {
      await api(`/api/customer/requests/${id}/cancel`, { method: "PATCH", body: { reason } });
      toast.success("Request cancelled");
      setCancelOpen(false);
      reload();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function pay() {
    setPaying(true);
    try {
      const res = await api("/api/payments/checkout", { method: "POST", body: { requestId: id } });
      window.location.href = res.url; // redirect to Stripe Checkout
    } catch (e) {
      toast.error(e.message);
      setPaying(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <Link href="/dashboard/requests" className="btn btn-ghost btn-sm mb-2 gap-1 px-0">
            <ArrowLeft className="h-4 w-4" /> My requests
          </Link>
          <h1 className="font-display text-2xl font-semibold md:text-3xl">
            Request <span className="font-mono text-primary">{r.requestNo}</span>
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-base-content/60">
            <StatusBadge status={r.status} /> <span>Payment:</span> <StatusBadge status={r.paymentStatus} /> <span>· created {fmtDate(r.createdAt, true)}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <button className="btn btn-ghost btn-sm gap-1" onClick={reload}>
            <RefreshCw className="h-4 w-4" /> Refresh
          </button>
          {canCancel && (
            <button className="btn btn-outline btn-error btn-sm gap-1" onClick={() => setCancelOpen(true)}>
              <XCircle className="h-4 w-4" /> Cancel request
            </button>
          )}
        </div>
      </div>

      {canPay && (
        <div className="flex flex-col items-start justify-between gap-4 rounded-2xl border border-warning/40 bg-warning/10 p-5 sm:flex-row sm:items-center">
          <div>
            <p className="font-semibold">Final collection fee is ready</p>
            <p className="text-sm text-base-content/70">
              Amount due: <span className="text-xl font-bold text-primary">{taka(r.finalFee)}</span>
              {r.paymentStatus === "FAILED" && <span className="ml-2 badge badge-error badge-sm">Last payment failed — please retry</span>}
            </p>
          </div>
          <button className="btn btn-primary gap-2" onClick={pay} disabled={paying}>
            {paying ? <span className="loading loading-spinner loading-sm" /> : <CreditCard className="h-4 w-4" />}
            {r.paymentStatus === "FAILED" || r.paymentStatus === "PENDING" ? "Retry payment" : "Pay now"}
          </button>
        </div>
      )}

      <ItemsTable request={r} />

      <div className="grid gap-6 lg:grid-cols-3">
        <PickupCard request={r} />
        <PersonCard title="Assigned operator" person={r.operator} />
        <div className="card-soft p-5">
          <h3 className="mb-3 font-semibold">Fees & payment</h3>
          <dl className="space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-base-content/55">Estimated fee</dt>
              <dd>{taka(r.estimatedFee)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-base-content/55">Final fee</dt>
              <dd className="font-bold text-primary">{taka(r.finalFee)}</dd>
            </div>
            <div className="flex justify-between">
              <dt className="text-base-content/55">Payment status</dt>
              <dd>
                <StatusBadge status={r.paymentStatus} />
              </dd>
            </div>
            {r.paidAt && (
              <div className="flex justify-between">
                <dt className="text-base-content/55">Paid on</dt>
                <dd>{fmtDate(r.paidAt, true)}</dd>
              </div>
            )}
          </dl>
        </div>
      </div>

      <div className="card-soft p-5">
        <h3 className="mb-4 font-semibold">Recycling summary</h3>
        <RecyclingSummary request={r} />
      </div>

      <div className="card-soft p-5">
        <h3 className="mb-4 font-semibold">Payment attempts</h3>
        <PaymentsList payments={data.payments} />
      </div>

      <StatusTimeline request={r} />

      <ConfirmDialog open={cancelOpen} onClose={() => setCancelOpen(false)} onConfirm={cancel} loading={busy} title="Cancel this request?" confirmText="Yes, cancel" text="You can only cancel before collection starts. This cannot be undone.">
        <textarea className="textarea textarea-bordered mt-4 w-full" placeholder="Reason (optional)" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={300} />
      </ConfirmDialog>
    </div>
  );
}
