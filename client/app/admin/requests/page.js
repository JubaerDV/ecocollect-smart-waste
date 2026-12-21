"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import { useApi, useDebounce, PageHeader, SearchInput, Pagination, TableSkeleton, EmptyState, ErrorBox } from "@/components/ui";
import RequestTable from "@/components/dashboard/RequestTable";
import { REQUEST_STATUSES, PAYMENT_STATUSES, STATUS_META } from "@/lib/constants";

export default function AdminRequests() {
  const [f, setF] = useState({ search: "", status: "ALL", paymentStatus: "ALL", area: "", sort: "newest", from: "", to: "", limit: 10 });
  const [page, setPage] = useState(1);
  const q = useDebounce(f.search);
  const areas = useApi(() => api("/api/public/areas", { auth: false }), []);
  const { data, loading, error, reload } = useApi(
    () => api("/api/admin/requests", { query: { ...f, search: q, page } }),
    [q, f.status, f.paymentStatus, f.area, f.sort, f.from, f.to, f.limit, page]
  );
  const set = (k) => (e) => {
    setF({ ...f, [k]: e.target ? e.target.value : e });
    setPage(1);
  };

  return (
    <div>
      <PageHeader title="Collection requests" subtitle="Review, approve, assign operators, reject or cancel requests." />
      <div className="card-soft mb-4 grid gap-3 p-4 md:grid-cols-2 xl:grid-cols-4">
        <SearchInput value={f.search} onChange={set("search")} placeholder="Request no or customer name..." />
        <select className="select select-bordered w-full" value={f.status} onChange={set("status")} aria-label="Request status">
          <option value="ALL">All request statuses</option>
          {REQUEST_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_META[s].label}
            </option>
          ))}
        </select>
        <select className="select select-bordered w-full" value={f.paymentStatus} onChange={set("paymentStatus")} aria-label="Payment status">
          <option value="ALL">All payment statuses</option>
          {PAYMENT_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_META[s].label}
            </option>
          ))}
        </select>
        <select className="select select-bordered w-full" value={f.area} onChange={set("area")} aria-label="Area">
          <option value="">All areas</option>
          {(areas.data || []).map((a) => (
            <option key={a._id} value={a._id}>
              {a.name}
            </option>
          ))}
        </select>
        <label className="input input-bordered flex w-full items-center gap-2 text-sm">
          <span className="opacity-60">From</span>
          <input type="date" className="grow" value={f.from} onChange={set("from")} />
        </label>
        <label className="input input-bordered flex w-full items-center gap-2 text-sm">
          <span className="opacity-60">To</span>
          <input type="date" className="grow" value={f.to} onChange={set("to")} />
        </label>
        <select className="select select-bordered w-full" value={f.sort} onChange={set("sort")} aria-label="Sort">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="feeHigh">Highest estimated fee</option>
          <option value="pickup">Pickup date (soonest)</option>
        </select>
        <select className="select select-bordered w-full" value={f.limit} onChange={set("limit")} aria-label="Rows per page">
          {[10, 20, 50].map((n) => (
            <option key={n} value={n}>
              {n} per page
            </option>
          ))}
        </select>
      </div>
      <ErrorBox error={error} onRetry={reload} />
      {loading ? (
        <TableSkeleton rows={8} cols={7} />
      ) : !data?.items.length ? (
        <EmptyState title="No requests match" text="Try changing the filters." />
      ) : (
        <>
          <RequestTable items={data.items} basePath="/admin/requests" show={{ customer: true, payment: true }} />
          <Pagination page={data.page} pages={data.pages} total={data.total} onChange={setPage} />
        </>
      )}
    </div>
  );
}
