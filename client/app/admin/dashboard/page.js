"use client";
import Link from "next/link";
import { Users, Truck, ClipboardList, Clock, CalendarCheck, CheckCircle2, Weight, Recycle, Wallet } from "lucide-react";
import { api } from "@/lib/api";
import { useApi, PageHeader, StatCard, StatSkeleton, ErrorBox, StatusBadge } from "@/components/ui";
import { ChartCard, MonthlyBar, MonthlyArea, DonutChart, StatusDonut, HorizontalBar } from "@/components/dashboard/Charts";
import { taka, kg, fmtDate } from "@/lib/constants";

export default function AdminDashboard() {
  const { data, loading, error, reload } = useApi(() => api("/api/admin/stats"), []);
  const c = data?.cards;

  return (
    <div>
      <PageHeader title="Admin dashboard" subtitle="Platform-wide statistics, generated live with MongoDB aggregation pipelines.">
        <button className="btn btn-ghost btn-sm" onClick={reload}>
          Refresh
        </button>
      </PageHeader>
      <ErrorBox error={error} onRetry={reload} />
      {loading ? (
        <StatSkeleton count={9} />
      ) : (
        data && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-3 2xl:grid-cols-5">
              <StatCard label="Total customers" value={c.totalCustomers} icon={Users} />
              <StatCard label="Total operators" value={c.totalOperators} icon={Truck} tone="secondary" />
              <StatCard label="Collection requests" value={c.totalRequests} icon={ClipboardList} tone="info" />
              <StatCard label="Pending requests" value={c.pendingRequests} icon={Clock} tone="warning" hint="Waiting for approval" />
              <StatCard label="Scheduled pickups" value={c.scheduledPickups} icon={CalendarCheck} tone="secondary" />
              <StatCard label="Completed requests" value={c.completedRequests} icon={CheckCircle2} tone="success" />
              <StatCard label="Total waste collected" value={kg(c.totalWasteCollected)} icon={Weight} tone="info" />
              <StatCard label="Total recycled waste" value={kg(c.totalRecycledWaste)} icon={Recycle} tone="success" />
              <StatCard label="Total revenue" value={taka(c.totalRevenue)} icon={Wallet} tone="accent" />
            </div>

            <div className="mt-6 grid gap-6 xl:grid-cols-2">
              <ChartCard title="Monthly collection requests" subtitle="Requests created in the last 12 months">
                <MonthlyBar data={data.monthlyRequests} dataKey="requests" label="Requests" />
              </ChartCard>
              <ChartCard title="Monthly revenue" subtitle="Verified payments only">
                <MonthlyArea data={data.monthlyRevenue} dataKey="revenue" label="Revenue" unit="৳" color="#6d5bd0" />
              </ChartCard>
              <ChartCard title="Waste category distribution" subtitle="Actual collected kg per category">
                <DonutChart data={data.categoryDistribution} nameKey="name" valueKey="collected" unit=" kg" />
              </ChartCard>
              <ChartCard title="Recycled vs non-recycled" subtitle="From processed recycling records">
                <DonutChart
                  data={[
                    { name: "Recyclable", value: data.recycling.recyclable, color: "#1f9d6b" },
                    { name: "Non-recyclable", value: data.recycling.nonRecyclable, color: "#9ca3af" },
                  ]}
                  unit=" kg"
                />
              </ChartCard>
              <ChartCard title="Collection request status distribution">
                <StatusDonut data={data.statusDistribution} />
              </ChartCard>
              <ChartCard title="Monthly waste collection" subtitle="Collected kg per month (by collection date)">
                <MonthlyBar data={data.monthlyWaste} dataKey="collected" label="Collected (kg)" color="#2f7fd8" />
              </ChartCard>
            </div>

            <div className="mt-6 grid gap-6 xl:grid-cols-2">
              <ChartCard title="Area-wise collection statistics">
                {data.areaStats.length ? (
                  <div className="overflow-x-auto">
                    <table className="table table-sm">
                      <thead>
                        <tr>
                          <th>Area</th>
                          <th className="text-right">Requests</th>
                          <th className="text-right">Completed</th>
                          <th className="text-right">Collected</th>
                          <th className="text-right">Revenue</th>
                        </tr>
                      </thead>
                      <tbody>
                        {data.areaStats.map((a) => (
                          <tr key={String(a.areaId)}>
                            <td>
                              {a.area} <span className="text-xs text-base-content/50">{a.city}</span>
                            </td>
                            <td className="text-right">{a.requests}</td>
                            <td className="text-right">{a.completed}</td>
                            <td className="text-right">{kg(a.collected)}</td>
                            <td className="text-right">{taka(a.revenue)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <p className="py-10 text-center text-sm text-base-content/50">No data yet</p>
                )}
              </ChartCard>
              <ChartCard title="Recycling center performance" subtitle="Recycled kg per center">
                <HorizontalBar data={data.centerPerformance} nameKey="name" valueKey="recycledKg" label="Recycled" unit=" kg" color="#1f9d6b" />
                {data.centerPerformance.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-2">
                    {data.centerPerformance.map((c2) => (
                      <span key={String(c2.centerId)} className="badge badge-ghost badge-sm">
                        {c2.name}: {c2.recyclingRate}% rate · {c2.batches} batches
                      </span>
                    ))}
                  </div>
                )}
              </ChartCard>
            </div>

            <div className="card-soft mt-6 p-5">
              <div className="mb-3 flex items-center justify-between">
                <h3 className="font-semibold">Latest requests</h3>
                <Link href="/admin/requests" className="link link-primary text-sm">
                  Manage requests
                </Link>
              </div>
              <div className="overflow-x-auto">
                <table className="table table-sm">
                  <tbody>
                    {data.recent.map((r) => (
                      <tr key={r._id} className="hover">
                        <td>
                          <Link href={`/admin/requests/${r._id}`} className="font-mono text-xs font-semibold text-primary">
                            {r.requestNo}
                          </Link>
                        </td>
                        <td>{r.customer?.name}</td>
                        <td>{r.pickup?.areaName}</td>
                        <td>{fmtDate(r.createdAt)}</td>
                        <td>{taka(r.estimatedFee)}</td>
                        <td>
                          <StatusBadge status={r.status} />
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </>
        )
      )}
    </div>
  );
}
