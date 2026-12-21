"use client";
import Link from "next/link";
import { ClipboardList, Clock, CalendarCheck, CheckCircle2, Weight, Wallet, PlusCircle, Recycle } from "lucide-react";
import { api } from "@/lib/api";
import { useApi, PageHeader, StatCard, StatSkeleton, StatusBadge, ErrorBox, EmptyState } from "@/components/ui";
import { ChartCard, StatusDonut } from "@/components/dashboard/Charts";
import { taka, kg, fmtDate } from "@/lib/constants";

export default function CustomerDashboard() {
  const { data, loading, error, reload } = useApi(() => api("/api/customer/stats"), []);

  return (
    <div>
      <PageHeader title="Dashboard" subtitle="An overview of your collection requests and payments.">
        <Link href="/dashboard/request-pickup" className="btn btn-primary gap-2">
          <PlusCircle className="h-4 w-4" /> Request Pickup
        </Link>
      </PageHeader>
      <ErrorBox error={error} onRetry={reload} />

      {loading ? (
        <StatSkeleton count={6} />
      ) : (
        data && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3">
              <StatCard label="Total requests" value={data.totalRequests} icon={ClipboardList} />
              <StatCard label="Pending requests" value={data.pendingRequests} icon={Clock} tone="warning" hint="Requested + approved" />
              <StatCard label="Scheduled pickups" value={data.scheduledPickups} icon={CalendarCheck} tone="secondary" />
              <StatCard label="Completed collections" value={data.completedCollections} icon={CheckCircle2} tone="success" />
              <StatCard label="Total waste collected" value={kg(data.totalWasteCollected)} icon={Weight} tone="info" hint={`${kg(data.totalRecycled)} recycled`} />
              <StatCard label="Total amount paid" value={taka(data.totalAmountPaid)} icon={Wallet} tone="accent" />
            </div>

            <div className="mt-6 grid gap-6 xl:grid-cols-[1.6fr_1fr]">
              <div className="card-soft p-5">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="font-semibold">Recent collection requests</h3>
                  <Link href="/dashboard/requests" className="link link-primary text-sm">
                    View all
                  </Link>
                </div>
                {data.recent.length === 0 ? (
                  <EmptyState
                    title="No requests yet"
                    text="Submit your first waste collection request."
                    action={
                      <Link href="/dashboard/request-pickup" className="btn btn-primary btn-sm">
                        Request pickup
                      </Link>
                    }
                  />
                ) : (
                  <div className="overflow-x-auto">
                    <table className="table">
                      <thead>
                        <tr>
                          <th>Request</th>
                          <th>Categories</th>
                          <th>Fee</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.recent.map((r) => (
                          <tr key={r._id} className="hover">
                            <td>
                              <Link href={`/dashboard/requests/${r._id}`} className="font-mono text-xs font-semibold text-primary">
                                {r.requestNo}
                              </Link>
                              <p className="text-xs text-base-content/50">{fmtDate(r.createdAt)}</p>
                            </td>
                            <td className="max-w-40 truncate text-sm">{r.items.map((i) => i.name).join(", ")}</td>
                            <td className="text-sm">{taka(r.finalFee ?? r.estimatedFee)}</td>
                            <td>
                              <StatusBadge status={r.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
              <ChartCard title="Request status overview" subtitle="All your requests by status">
                <StatusDonut data={data.statusOverview} />
              </ChartCard>
            </div>

            <div className="mt-6 flex items-center gap-4 rounded-2xl bg-primary p-6 text-primary-content">
              <Recycle className="h-10 w-10 shrink-0 text-accent" />
              <p className="text-sm">
                You have helped recycle <span className="font-bold">{kg(data.totalRecycled)}</span> of waste so far. Keep sorting — every kilogram counts!
              </p>
            </div>
          </>
        )
      )}
    </div>
  );
}
