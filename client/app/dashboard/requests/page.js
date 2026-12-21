"use client";
import Link from "next/link";
import { useState } from "react";
import { PlusCircle } from "lucide-react";
import { api } from "@/lib/api";
import { useApi, useDebounce, PageHeader, SearchInput, Pagination, TableSkeleton, EmptyState, ErrorBox } from "@/components/ui";
import RequestTable from "@/components/dashboard/RequestTable";
import { REQUEST_STATUSES, STATUS_META } from "@/lib/constants";

export default function MyRequestsPage() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [sort, setSort] = useState("newest");
  const [page, setPage] = useState(1);
  const q = useDebounce(search);

  const { data, loading, error, reload } = useApi(() => api("/api/customer/requests", { query: { search: q, status, sort, page, limit: 10 } }), [q, status, sort, page]);

  return (
    <div>
      <PageHeader title="My collection requests" subtitle="Track every request you have made.">
        <Link href="/dashboard/request-pickup" className="btn btn-primary gap-2">
          <PlusCircle className="h-4 w-4" /> New request
        </Link>
      </PageHeader>

      <div className="mb-4 flex flex-col gap-3 md:flex-row md:items-center">
        <SearchInput value={search} onChange={(v) => (setSearch(v), setPage(1))} placeholder="Search request number..." />
        <select className="select select-bordered md:w-52" value={status} onChange={(e) => (setStatus(e.target.value), setPage(1))} aria-label="Filter by status">
          <option value="ALL">All statuses</option>
          {REQUEST_STATUSES.map((s) => (
            <option key={s} value={s}>
              {STATUS_META[s].label}
            </option>
          ))}
        </select>
        <select className="select select-bordered md:w-48" value={sort} onChange={(e) => setSort(e.target.value)} aria-label="Sort">
          <option value="newest">Newest first</option>
          <option value="oldest">Oldest first</option>
        </select>
      </div>

      <ErrorBox error={error} onRetry={reload} />
      {loading ? (
        <TableSkeleton />
      ) : !data?.items.length ? (
        <EmptyState title="No requests found" text={q || status !== "ALL" ? "Try changing the search or filter." : "You have not requested any pickup yet."} />
      ) : (
        <>
          <RequestTable items={data.items} basePath="/dashboard/requests" show={{ payment: true, weight: true }} />
          <Pagination page={data.page} pages={data.pages} total={data.total} onChange={setPage} />
        </>
      )}
    </div>
  );
}
