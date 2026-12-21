"use client";
import { useState } from "react";
import { api } from "@/lib/api";
import { useApi, useDebounce, PageHeader, SearchInput, Pagination, TableSkeleton, EmptyState, ErrorBox } from "@/components/ui";
import { Avatar } from "@/components/Navbar";
import { taka, fmtDate } from "@/lib/constants";

export default function AdminCustomers() {
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const q = useDebounce(search);
  const { data, loading, error, reload } = useApi(() => api("/api/admin/customers", { query: { search: q, page } }), [q, page]);

  return (
    <div>
      <PageHeader title="Customers" subtitle="Registered customer accounts (public registration creates customers only)." />
      <div className="mb-4">
        <SearchInput value={search} onChange={(v) => (setSearch(v), setPage(1))} placeholder="Name, email or phone..." />
      </div>
      <ErrorBox error={error} onRetry={reload} />
      {loading ? (
        <TableSkeleton />
      ) : !data?.items.length ? (
        <EmptyState title="No customers found" />
      ) : (
        <>
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Phone</th>
                  <th className="text-right">Requests</th>
                  <th className="text-right">Total paid</th>
                  <th>Joined</th>
                </tr>
              </thead>
              <tbody>
                {data.items.map((c) => (
                  <tr key={c._id} className="hover">
                    <td>
                      <div className="flex items-center gap-3">
                        <Avatar user={c} />
                        <div>
                          <p className="font-semibold">{c.name}</p>
                          <p className="text-xs text-base-content/55">{c.email}</p>
                        </div>
                      </div>
                    </td>
                    <td className="text-sm">{c.phone || "—"}</td>
                    <td className="text-right">{c.requests}</td>
                    <td className="text-right">{taka(c.spent)}</td>
                    <td className="text-sm">{fmtDate(c.createdAt)}</td>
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
