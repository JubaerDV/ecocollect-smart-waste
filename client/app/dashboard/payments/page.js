"use client";
import Link from "next/link";
import { useState } from "react";
import { Eye } from "lucide-react";
import { api } from "@/lib/api";
import { useApi, useDebounce, PageHeader, SearchInput, Pagination, TableSkeleton, EmptyState, ErrorBox, StatusBadge, Modal, Spinner, InfoRow } from "@/components/ui";
import { taka, kg, fmtDate } from "@/lib/constants";

function PaymentDetails({ id, onClose }) {
  const { data, loading, error } = useApi(() => (id ? api(`/api/customer/payments/${id}`) : Promise.resolve(null)), [id]);
  return (
    <Modal open={!!id} onClose={onClose} title="Payment details">
      {loading ? (
        <Spinner />
      ) : error ? (
        <ErrorBox error={error} />
      ) : (
        data && (
          <div>
            <dl className="divide-y divide-base-200">
              <InfoRow label="Request number">{data.payment.requestNo}</InfoRow>
              <InfoRow label="Transaction ID">
                <span className="break-all font-mono text-xs">{data.payment.transactionId || "—"}</span>
              </InfoRow>
              <InfoRow label="Checkout session">
                <span className="break-all font-mono text-xs">{data.payment.sessionId}</span>
              </InfoRow>
              <InfoRow label="Amount">{taka(data.payment.amount)}</InfoRow>
              <InfoRow label="Currency">{data.payment.currency?.toUpperCase()}</InfoRow>
              <InfoRow label="Method">
                <span className="capitalize">
                  {data.payment.provider} · {data.payment.method}
                </span>
              </InfoRow>
              <InfoRow label="Status">
                <StatusBadge status={data.payment.status} />
              </InfoRow>
              <InfoRow label="Payment date">{fmtDate(data.payment.paidAt || data.payment.createdAt, true)}</InfoRow>
              {data.payment.failureReason && <InfoRow label="Note">{data.payment.failureReason}</InfoRow>}
            </dl>
            {data.request && (
              <div className="mt-4 rounded-xl bg-base-200 p-4 text-sm">
                <p className="mb-2 font-semibold">Fee breakdown</p>
                {data.request.items.map((i) => (
                  <p key={i._id} className="flex justify-between">
                    <span>
                      {i.name} · {kg(i.actualWeight)} × {taka(i.unitPrice)}
                    </span>
                    <span>{taka(i.subtotal)}</span>
                  </p>
                ))}
                <p className="mt-2 flex justify-between border-t border-base-300 pt-2 font-bold">
                  <span>Total</span>
                  <span>{taka(data.request.finalFee)}</span>
                </p>
              </div>
            )}
          </div>
        )
      )}
    </Modal>
  );
}

export default function PaymentHistory() {
  const [search, setSearch] = useState("");
  const [status, setStatus] = useState("ALL");
  const [page, setPage] = useState(1);
  const [view, setView] = useState(null);
  const q = useDebounce(search);
  const { data, loading, error, reload } = useApi(() => api("/api/customer/payments", { query: { search: q, status, page } }), [q, status, page]);

  return (
    <div>
      <PageHeader title="Payment history" subtitle="All payment attempts for your collection requests." />
      <div className="mb-4 flex flex-col gap-3 md:flex-row">
        <SearchInput value={search} onChange={(v) => (setSearch(v), setPage(1))} placeholder="Search request number..." />
        <select className="select select-bordered md:w-48" value={status} onChange={(e) => (setStatus(e.target.value), setPage(1))} aria-label="Filter by payment status">
          <option value="ALL">All statuses</option>
          {["PAID", "PENDING", "FAILED", "CANCELLED"].map((s) => (
            <option key={s}>{s}</option>
          ))}
        </select>
      </div>
      <ErrorBox error={error} onRetry={reload} />
      {loading ? (
        <TableSkeleton />
      ) : !data?.items.length ? (
        <EmptyState title="No payments yet" text="Payments appear here after you pay a collection fee." />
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
                  <th />
                </tr>
              </thead>
              <tbody>
                {data.items.map((p) => (
                  <tr key={p._id} className="hover">
                    <td>
                      <Link href={`/dashboard/requests/${p.request}`} className="font-mono text-xs font-semibold text-primary">
                        {p.requestNo}
                      </Link>
                    </td>
                    <td className="max-w-44 truncate font-mono text-xs">{p.transactionId || "—"}</td>
                    <td className="text-right font-medium">{taka(p.amount)}</td>
                    <td className="capitalize">{p.method}</td>
                    <td className="whitespace-nowrap text-sm">{fmtDate(p.paidAt || p.createdAt, true)}</td>
                    <td>
                      <StatusBadge status={p.status} />
                    </td>
                    <td>
                      <button className="btn btn-ghost btn-xs gap-1" onClick={() => setView(p._id)}>
                        <Eye className="h-3.5 w-3.5" /> Details
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <Pagination page={data.page} pages={data.pages} total={data.total} onChange={setPage} />
        </>
      )}
      <PaymentDetails id={view} onClose={() => setView(null)} />
    </div>
  );
}
