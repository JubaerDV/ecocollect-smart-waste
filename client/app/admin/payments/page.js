"use client";
import Link from "next/link";
import { useState } from "react";
import { api } from "@/lib/api";
import { useApi, useDebounce, PageHeader, SearchInput, Pagination, TableSkeleton, EmptyState, ErrorBox, StatusBadge } from "@/components/ui";
import { taka, fmtDate } from "@/lib/constants";

export default function AdminPayments() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(1);
  const q = useDebounce(search);
  const { data, loading, error, reload } = useApi(() => api("/api/admin/payments", { query: { search: q, status, page } }), [q, status, page]);

  return (
    <div>
      <PageHeader title="Payments" subtitle="All Stripe transactions. Only server-verified payments are marked PAID." />
      <div className="mb-4 flex flex-col gap-3 md:flex-row">
        <SearchInput value={search} onChange={(v) => (setSearch(v), setPage(1))} placeholder="Request no or transaction id..." />
        <select className="select select-bordered md:w-48" value={status} onChange={(e) => (setStatus(e.target.value), setPage(1))} aria-label="Status">
          <option value="ALL">All statuses</option>
          {["PAID", "PENDING", "FAILED", "CANCELLED", "DUPLICATE"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <ErrorBox error={error} onRetry={reload} />
      {loading ? (
        <TableSkeleton />
      ) : !data?.items.length ? (
        <EmptyState title="No payments" />
      ) : (
        <>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Request</th>
                  <th>Transaction ID</th>
                  <th className="text-right">Amount</th>
                  <th>Method</th>
                  <th>Date</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((p) => (
                  <tr key={p._id} className="hover">
                    <td>
                      <Link href={`/admin/requests/${p.request}`} className="font-mono text-xs font-semibold text-primary">
                        {p.requestNo}
                      </Link>
                    </td>
                    <td className="max-w-52 truncate font-mono text-xs">{p.transactionId || "—"}</td>
                    <td className="text-right font-medium">{taka(p.amount)}</td>
                    <td className="capitalize">
                      {p.provider} · {p.method}
                    </td>
                    <td className="text-sm">{fmtDate(p.paidAt || p.createdAt, true)}</td>
                    <td>
                      <StatusBadge status={p.status} />
                      {p.failureReason && <p className="mt-1 max-w-40 truncate text-xs text-base-content/50">{p.failureReason}</p>}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={data.page} pages={data.pages} total={data.total} onChange={setPage} />
        </>
      )}
    </div>
  );
}
