"use client";
import Link from "next/link";
import { ClipboardList, Sparkles, CalendarCheck, PackageCheck, CheckCircle2, Weight } from "lucide-react";
import { api } from "@/lib/api";
import { useApi, PageHeader, StatCard, StatSkeleton, ErrorBox, StatusBadge, EmptyState } from "@/components/ui";
import { ChartCard, StatusDonut, DonutChart, MultiLine } from "@/components/dashboard/Charts";
import { kg, fmtDate } from "@/lib/constants";

export default function OperatorDashboard() {
  const { data, loading, error, reload } = useApi(() => api("/api/operator/stats"), []);

  return (
    <div>
      <PageHeader title="Operator dashboard" subtitle="Your assigned pickups and collection performance." />
      <ErrorBox error={error} onRetry={reload} />
      {loading ? (
        <StatSkeleton count={5} />
      ) : (
        data && (
          <>
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-5">
              <StatCard label="Total assigned" value={data.totalAssigned} icon={ClipboardList} />
              <StatCard label="New assigned" value={data.newAssigned} icon={Sparkles} tone="info" hint="Need scheduling" />
              <StatCard label="Scheduled pickups" value={data.scheduled} icon={CalendarCheck} tone="secondary" />
              <StatCard label="Collected" value={data.collected} icon={PackageCheck} tone="warning" hint="Collected → paid" />
              <StatCard label="Completed" value={data.completed} icon={CheckCircle2} tone="success" />
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-3">
              <div className="card-soft flex items-center gap-4 p-5 lg:col-span-1">
                <div className="grid h-14 w-14 place-items-center rounded-2xl bg-primary text-primary-content">
                  <Weight className="h-7 w-7" />
                </div>
                <div>
                  <p className="text-xs uppercase tracking-wide text-base-content/55">Total collected waste</p>
                  <p className="font-display text-3xl font-semibold">{kg(data.totals.collected)}</p>
                  <p className="text-xs text-base-content/55">
                    {kg(data.totals.recyclable)} recyclable · {kg(data.totals.nonRecyclable)} non-recyclable
                  </p>
                </div>
              </div>
              <div className="card-soft p-5 lg:col-span-2">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="font-semibold">Upcoming pickups</h3>
                  <Link href="/operator/requests" className="link link-primary text-sm">
                    All requests
                  </Link>
                </div>
                {data.upcoming.length === 0 ? (
                  <p className="text-sm text-base-content/55">No upcoming pickups.</p>
                ) : (
                  <ul className="divide-y divide-base-200">
                    {data.upcoming.map((r) => (
                      <li key={r._id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
                        <div>
                          <Link href={`/operator/requests/${r._id}`} className="font-mono text-xs font-semibold text-primary">
                            {r.requestNo}
                          </Link>
                          <p className="text-sm">
                            {r.customer.name} · {r.pickup.areaName}
                          </p>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          {fmtDate(r.schedule?.date || r.pickup.preferredDate)}
                          <StatusBadge status={r.status} />
                        </div>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>

            <div className="mt-6 grid gap-6 lg:grid-cols-2">
              <ChartCard title="Collection statistics" subtitle="Monthly collected weight & requests">
                <MultiLine
                  data={data.monthly}
                  lines={[
                    { key: "weight", label: "Weight (kg)", color: "#136f4a" },
                    { key: "requests", label: "Requests", color: "#e7a21b" },
                  ]}
                />
              </ChartCard>
              <ChartCard title="Waste category distribution" subtitle="Actual collected kg by category">
                <DonutChart data={data.categoryDistribution} nameKey="name" valueKey="weight" unit=" kg" />
              </ChartCard>
              <ChartCard title="My request status" subtitle="All assigned requests" className="lg:col-span-2">
                {data.statusDistribution.length ? <StatusDonut data={data.statusDistribution} /> : <EmptyState title="No assigned requests yet" />}
              </ChartCard>
            </div>
          </>
        )
      )}
    </div>
  );
}
