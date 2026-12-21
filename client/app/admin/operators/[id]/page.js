"use client";
import Link from "next/link";
import { use } from "react";
import { ArrowLeft, ClipboardList, Activity, CheckCircle2, Weight } from "lucide-react";
import { api } from "@/lib/api";
import { useApi, Spinner, ErrorBox, StatCard, StatusBadge, EmptyState, InfoRow } from "@/components/ui";
import { Avatar } from "@/components/Navbar";
import { kg, taka, fmtDate } from "@/lib/constants";

export default function OperatorDetails({ params }) {
  const { id } = use(params);
  const { data, loading, error, reload } = useApi(() => api(`/api/admin/operators/${id}`), [id]);
  if (loading) return <Spinner />;
  if (error) return <ErrorBox error={error} onRetry={reload} />;
  const { operator: o, requests } = data;

  return (
    <div className="space-y-6">
      <Link href="/admin/operators" className="btn btn-ghost btn-sm gap-1 px-0">
        <ArrowLeft className="h-4 w-4" /> Operators
      </Link>
      <div className="card-soft flex flex-col gap-6 p-6 md:flex-row md:items-center">
        <Avatar user={o} size="h-20 w-20 text-2xl" />
        <div className="flex-1">
          <h1 className="font-display text-2xl font-semibold">{o.name}</h1>
          <dl className="mt-2 grid gap-x-8 sm:grid-cols-2">
            <InfoRow label="Email">{o.email}</InfoRow>
            <InfoRow label="Phone">{o.phone || "—"}</InfoRow>
            <InfoRow label="Status">
              <span className={`badge badge-sm ${o.isActive === false ? "badge-error" : "badge-success"}`}>{o.isActive === false ? "Inactive" : "Active"}</span>
            </InfoRow>
            <InfoRow label="Joined">{fmtDate(o.createdAt)}</InfoRow>
          </dl>
        </div>
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Assigned requests" value={o.stats.assigned} icon={ClipboardList} />
        <StatCard label="Active jobs" value={o.stats.active} icon={Activity} tone="warning" />
        <StatCard label="Completed" value={o.stats.completed} icon={CheckCircle2} tone="success" />
        <StatCard label="Waste collected" value={kg(o.stats.collectedKg)} icon={Weight} tone="info" />
      </div>
      <div>
        <h2 className="mb-3 font-semibold">Assigned collection requests</h2>
        {requests.length === 0 ? (
          <EmptyState title="No requests assigned yet" />
        ) : (
          <div className="table-wrap">
            <table className="table">
              <thead>
                <tr>
                  <th>Request</th>
                  <th>Customer</th>
                  <th>Area</th>
                  <th>Pickup</th>
                  <th className="text-right">Fee</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r._id} className="hover">
                    <td>
                      <Link href={`/admin/requests/${r._id}`} className="font-mono text-xs font-semibold text-primary">
                        {r.requestNo}
                      </Link>
                    </td>
                    <td>{r.customer?.name}</td>
                    <td>{r.pickup?.areaName}</td>
                    <td>{fmtDate(r.pickup?.preferredDate)}</td>
                    <td className="text-right">{taka(r.finalFee ?? r.estimatedFee)}</td>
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
    </div>
  );
}
