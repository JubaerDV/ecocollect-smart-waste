"use client";
import Link from "next/link";
import { useState } from "react";
import toast from "react-hot-toast";
import { CheckCircle2, Recycle } from "lucide-react";
import { api } from "@/lib/api";
import { useApi, useDebounce, PageHeader, SearchInput, Pagination, TableSkeleton, EmptyState, ErrorBox, StatusBadge, ConfirmDialog } from "@/components/ui";
import { RecyclingSummary } from "@/components/dashboard/RequestParts";
import { kg, fmtDate } from "@/lib/constants";

function ItemForm({ request, item, centers, onSaved }) {
  const [f, setF] = useState({
    recyclableWeight: item.recyclableWeight ?? "",
    nonRecyclableWeight: item.nonRecyclableWeight ?? "",
    recyclingCenterId: item.recyclingCenter || "",
    processingNotes: item.processingNotes || "",
  });
  const [err, setErr] = useState("");
  const [busy, setBusy] = useState(false);
  const sum = (Number(f.recyclableWeight) || 0) + (Number(f.nonRecyclableWeight) || 0);
  const matches = Math.abs(sum - item.actualWeight) < 0.01;

  async function save(e) {
    e.preventDefault();
    if (f.recyclableWeight === "" || f.nonRecyclableWeight === "") return setErr("Enter both weights");
    if (Number(f.recyclableWeight) < 0 || Number(f.nonRecyclableWeight) < 0) return setErr("Weights cannot be negative");
    if (!matches) return setErr(`Recyclable + non-recyclable must equal ${item.actualWeight} kg`);
    if (f.processingNotes.trim().length < 3) return setErr("Add short processing notes");
    setErr("");
    setBusy(true);
    try {
      const res = await api(`/api/operator/requests/${request._id}/recycling/${item._id}`, { method: "PATCH", body: f });
      toast.success(res.message);
      onSaved(res.request);
    } catch (e2) {
      setErr(e2.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form onSubmit={save} className="rounded-xl border border-base-300 p-4">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <p className="font-semibold">
          {item.name} <span className="text-sm font-normal text-base-content/55">· collected {kg(item.actualWeight)}</span>
        </p>
        <StatusBadge status={item.processingStatus} />
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className="field-label">Recyclable (kg)</label>
          <input type="number" min="0" step="0.01" className="input input-bordered input-sm w-full" value={f.recyclableWeight} onChange={(e) => setF({ ...f, recyclableWeight: e.target.value })} />
        </div>
        <div>
          <label className="field-label">Non-recyclable (kg)</label>
          <input type="number" min="0" step="0.01" className="input input-bordered input-sm w-full" value={f.nonRecyclableWeight} onChange={(e) => setF({ ...f, nonRecyclableWeight: e.target.value })} />
        </div>
        <div>
          <label className="field-label">Recycling center (optional)</label>
          <select className="select select-bordered select-sm w-full" value={f.recyclingCenterId} onChange={(e) => setF({ ...f, recyclingCenterId: e.target.value })}>
            <option value="">— None —</option>
            {centers.map((c) => (
              <option key={c._id} value={c._id}>
                {c.name}
              </option>
            ))}
          </select>
        </div>
        <div>
          <label className="field-label">Processing notes *</label>
          <input className="input input-bordered input-sm w-full" maxLength={500} value={f.processingNotes} onChange={(e) => setF({ ...f, processingNotes: e.target.value })} placeholder="e.g. Shredded & baled" />
        </div>
      </div>
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
        <p className={`text-xs ${matches ? "text-success" : "text-base-content/55"}`}>
          {sum.toFixed(2)} / {item.actualWeight} kg {matches ? "✓ matches collected weight" : ""}
        </p>
        <button className="btn btn-primary btn-sm" disabled={busy}>
          {busy && <span className="loading loading-spinner loading-xs" />}
          {item.processingStatus === "PROCESSED" ? "Update" : "Save & mark processed"}
        </button>
      </div>
      {err && <p className="field-error">{err}</p>}
    </form>
  );
}

export default function RecyclingPage() {
  const [tab, setTab] = useState("PAID");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [completeId, setCompleteId] = useState(null);
  const [busy, setBusy] = useState(false);
  const q = useDebounce(search);
  const list = useApi(() => api("/api/operator/recycling", { query: { status: tab, search: q, page } }), [tab, q, page]);
  const centers = useApi(() => api("/api/operator/recycling-centers"), []);

  function replace(updated) {
    list.setData({ ...list.data, items: list.data.items.map((r) => (r._id === updated._id ? updated : r)) });
  }

  async function complete() {
    setBusy(true);
    try {
      await api(`/api/operator/requests/${completeId}/complete`, { method: "PATCH" });
      toast.success("Request marked as COMPLETED");
      setCompleteId(null);
      list.reload();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div>
      <PageHeader title="Waste sorting & recycling" subtitle="Record how paid collections were processed. Recyclable + non-recyclable must equal the collected weight." />
      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div role="tablist" className="tabs tabs-box w-fit">
          <button role="tab" className={`tab ${tab === "PAID" ? "tab-active" : ""}`} onClick={() => (setTab("PAID"), setPage(1))}>
            To process
          </button>
          <button role="tab" className={`tab ${tab === "COMPLETED" ? "tab-active" : ""}`} onClick={() => (setTab("COMPLETED"), setPage(1))}>
            Completed
          </button>
        </div>
        <SearchInput value={search} onChange={(v) => (setSearch(v), setPage(1))} placeholder="Search request number..." />
      </div>

      <ErrorBox error={list.error || centers.error} onRetry={list.reload} />
      {list.loading ? (
        <TableSkeleton rows={4} />
      ) : !list.data?.items.length ? (
        <EmptyState title={tab === "PAID" ? "Nothing to process" : "No completed requests yet"} text={tab === "PAID" ? "Paid collections assigned to you will appear here." : ""} />
      ) : (
        <div className="space-y-5">
          {list.data.items.map((r) => {
            const allDone = r.items.every((i) => i.processingStatus === "PROCESSED");
            return (
              <div key={r._id} className="card-soft p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <Link href={`/operator/requests/${r._id}`} className="font-mono text-sm font-semibold text-primary">
                      {r.requestNo}
                    </Link>
                    <p className="text-sm text-base-content/60">
                      {r.customer.name} · paid {fmtDate(r.paidAt)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge status={r.status} />
                    {r.status === "PAID" && (
                      <button className="btn btn-success btn-sm gap-1" disabled={!allDone} onClick={() => setCompleteId(r._id)} title={allDone ? "" : "Process every category first"}>
                        <CheckCircle2 className="h-4 w-4" /> Mark completed
                      </button>
                    )}
                  </div>
                </div>
                {r.status === "PAID" ? (
                  <div className="space-y-3">
                    {r.items.map((it) => (
                      <ItemForm key={it._id} request={r} item={it} centers={centers.data || []} onSaved={replace} />
                    ))}
                  </div>
                ) : (
                  <RecyclingSummary request={r} />
                )}
              </div>
            );
          })}
          <Pagination page={list.data.page} pages={list.data.pages} total={list.data.total} onChange={setPage} />
        </div>
      )}

      <ConfirmDialog
        open={!!completeId}
        onClose={() => setCompleteId(null)}
        onConfirm={complete}
        loading={busy}
        danger={false}
        title="Mark request as completed?"
        confirmText="Complete"
        text="All categories are processed. The customer will be notified and the recycling report becomes final."
      >
        <div className="mt-3 flex items-center gap-2 text-sm text-success">
          <Recycle className="h-4 w-4" /> Great job keeping waste out of landfills!
        </div>
      </ConfirmDialog>
    </div>
  );
}
