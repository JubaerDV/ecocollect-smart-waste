"use client";
import Link from "next/link";
import { use, useState } from "react";
import { useRouter } from "next/navigation";
import toast from "react-hot-toast";
import { ArrowLeft, CheckCircle2, XCircle, UserCog, Ban, Trash2 } from "lucide-react";
import { api } from "@/lib/api";
import { useApi, Spinner, ErrorBox, StatusBadge, Modal, ConfirmDialog } from "@/components/ui";
import { StatusTimeline, ItemsTable, RecyclingSummary, PersonCard, PickupCard, PaymentsList } from "@/components/dashboard/RequestParts";
import { fmtDate } from "@/lib/constants";

export default function AdminRequestDetails({ params }) {
  const { id } = use(params);
  const router = useRouter();
  const { data, loading, error, reload } = useApi(() => api(`/api/admin/requests/${id}`), [id]);
  const ops = useApi(() => api("/api/admin/operators/active"), []);
  const [modal, setModal] = useState(""); // approve | assign | reject | cancel | delete
  const [operatorId, setOperatorId] = useState("");
  const [reason, setReason] = useState("");
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState("");

  if (loading) return <Spinner label="Loading request..." />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const r = data.request;
  const beforeCollection = ["REQUESTED", "APPROVED", "SCHEDULED"].includes(r.status);

  const open = (m) => {
    setErr("");
    setReason("");
    setOperatorId("");
    setModal(m);
  };

  async function act() {
    setErr("");
    if ((modal === "approve" || modal === "assign") && !operatorId) return setErr("Select an active operator");
    if (modal === "reject" && reason.trim().length < 5) return setErr("Write a rejection reason (min 5 characters)");
    setBusy(true);
    try {
      if (modal === "delete") {
        await api(`/api/admin/requests/${id}`, { method: "DELETE" });
        toast.success("Request deleted");
        return router.push("/admin/requests");
      }
      const body = modal === "approve" || modal === "assign" ? { operatorId } : { reason };
      const res = await api(`/api/admin/requests/${id}/${modal}`, { method: "PATCH", body });
      toast.success(res.message);
      setModal("");
      reload();
    } catch (e) {
      setErr(e.message);
    } finally {
      setBusy(false);
    }
  }

  const titles = { approve: "Approve & assign operator", assign: "Re-assign operator", reject: "Reject request", cancel: "Cancel request" };

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <Link href="/admin/requests" className="btn btn-ghost btn-sm mb-2 gap-1 px-0">
            <ArrowLeft className="h-4 w-4" /> All requests
          </Link>
          <h1 className="font-display text-2xl font-semibold md:text-3xl">
            Request <span className="font-mono text-primary">{r.requestNo}</span>
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-base-content/60">
            <StatusBadge status={r.status} /> <StatusBadge status={r.paymentStatus} /> · {fmtDate(r.createdAt, true)}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          {r.status === "REQUESTED" && (
            <button className="btn btn-primary btn-sm gap-1" onClick={() => open("approve")}>
              <CheckCircle2 className="h-4 w-4" /> Approve & assign
            </button>
          )}
          {["APPROVED", "SCHEDULED"].includes(r.status) && (
            <button className="btn btn-outline btn-sm gap-1" onClick={() => open("assign")}>
              <UserCog className="h-4 w-4" /> Re-assign operator
            </button>
          )}
          {beforeCollection && (
            <>
              <button className="btn btn-outline btn-error btn-sm gap-1" onClick={() => open("reject")}>
                <XCircle className="h-4 w-4" /> Reject
              </button>
              <button className="btn btn-ghost btn-sm gap-1" onClick={() => open("cancel")}>
                <Ban className="h-4 w-4" /> Cancel
              </button>
            </>
          )}
          {["REQUESTED", "REJECTED", "CANCELLED"].includes(r.status) && !data.payments.length && (
            <button className="btn btn-ghost btn-sm gap-1 text-error" onClick={() => open("delete")}>
              <Trash2 className="h-4 w-4" /> Delete
            </button>
          )}
        </div>
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        <PersonCard title="Customer" person={r.customer} />
        <PersonCard title="Assigned operator" person={r.operator} />
        <PickupCard request={r} />
      </div>
      <ItemsTable request={r} />
      <div className="grid gap-6 xl:grid-cols-2">
        <div className="card-soft p-5">
          <h3 className="mb-4 font-semibold">Recycling summary</h3>
          <RecyclingSummary request={r} />
        </div>
        <div className="card-soft p-5">
          <h3 className="mb-4 font-semibold">Payments</h3>
          <PaymentsList payments={data.payments} />
        </div>
      </div>
      <StatusTimeline request={r} />

      <Modal open={["approve", "assign", "reject", "cancel"].includes(modal)} onClose={() => setModal("")} title={titles[modal] || ""}>
        {(modal === "approve" || modal === "assign") && (
          <div>
            <label className="field-label">Select an active operator *</label>
            {ops.loading ? (
              <div className="skeleton h-10 w-full" />
            ) : (
              <select className="select select-bordered w-full" value={operatorId} onChange={(e) => setOperatorId(e.target.value)}>
                <option value="">— Choose operator —</option>
                {(ops.data || [])
                  .filter((o) => String(o._id) !== String(r.operator?.id))
                  .map((o) => (
                    <option key={o._id} value={o._id}>
                      {o.name} · {o.active} active job(s)
                    </option>
                  ))}
              </select>
            )}
            {!ops.loading && !ops.data?.length && <p className="mt-2 text-sm text-warning">No active operators. Create one first.</p>}
            <p className="mt-2 text-xs text-base-content/55">The customer and the operator will be notified.</p>
          </div>
        )}
        {(modal === "reject" || modal === "cancel") && (
          <div>
            <label className="field-label">{modal === "reject" ? "Rejection reason *" : "Reason (optional)"}</label>
            <textarea className="textarea textarea-bordered w-full" rows={3} maxLength={500} value={reason} onChange={(e) => setReason(e.target.value)} placeholder={modal === "reject" ? "e.g. Area temporarily not served" : ""} />
          </div>
        )}
        {err && <p className="field-error mt-2">{err}</p>}
        <div className="modal-action">
          <button className="btn btn-ghost" onClick={() => setModal("")} disabled={busy}>
            Close
          </button>
          <button className={`btn ${modal === "reject" || modal === "cancel" ? "btn-error" : "btn-primary"}`} onClick={act} disabled={busy}>
            {busy && <span className="loading loading-spinner loading-xs" />} Confirm
          </button>
        </div>
      </Modal>

      <ConfirmDialog open={modal === "delete"} onClose={() => setModal("")} onConfirm={act} loading={busy} title="Delete this request permanently?" confirmText="Delete" text="Only requests without collection or payment records can be deleted.">
        {err && <p className="field-error mt-2">{err}</p>}
      </ConfirmDialog>
    </div>
  );
}
