"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import { useApi, useDebounce, PageHeader, SearchInput, Pagination, TableSkeleton, EmptyState, ErrorBox } from "@/components/ui";
import RequestTable from "@/components/dashboard/RequestTable";
import { REQUEST_STATUSES, STATUS_META } from "@/lib/constants";

export default function OperatorRequests() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const q = useDebounce(search);
  const { data, loading, error, reload } = useApi(() => api("/api/operator/requests", { query: { search: q, status, sort, page } }), [q, status, sort, page]);

  return (
    <div>
      <PageHeader title="My assigned requests" subtitle="Only requests assigned to you by the admin are shown." />
      <div className="mb-4 flex flex-col gap-3 md:flex-row">
        <SearchInput value={search} onChange={(v) => (setSearch(v), setPage(1))} placeholder="Request no, customer, area..." />
        <select className="select select-bordered md:w-52" value={status} onChange={(e) => (setStatus(e.target.value), setPage(1))} aria-label="Filter status">
          <option value="ALL">All statuses</option>
          {REQUEST_STATUSES.filter((s) => s !== "REQUESTED").map((s) => (
            <option key={s} value={s}>
              {STATUS_META[s].label}
            </option>
          ))}
        </select>
        <select className="select select-bordered md:w-52" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
          <option value="pickup">Pickup date (soonest)</option>
        </select>
      </div>
      <ErrorBox error={error} onRetry={reload} />
      {loading ? (
        <TableSkeleton />
      ) : !data?.items.length ? (
        <EmptyState title="No assigned requests" text="When the admin assigns a pickup to you, it will appear here." />
      ) : (
        <>
          <RequestTable items={data.items} basePath="/operator/requests" show={{ customer: true, address: true, weight: true }} />
          <Pagination page={data.page} pages={data.pages} total={data.total} onChange={setPage} />
        </>
      )}
    </div>
  );
}
