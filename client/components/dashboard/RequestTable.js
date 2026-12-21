"use client";
import Link from "next/link";
import { Eye } from "lucide-react";
import { StatusBadge } from "@/components/ui";
import { taka, kg, fmtDate } from "@/lib/constants";

/**
 * Generic requests table used by customer, operator and admin lists.
 * columns: which optional columns to show.
 */
export default function RequestTable({ items, basePath, show = {} }) {
  return (
    <div className="table-wrap">
      <table className="table">
        <thead>
          <tr>
            <th>Request</th>
            {show.customer && <th>Customer</th>}
            <th>Categories</th>
            {show.address && <th>Pickup address</th>}
            <th>Pickup date</th>
            {show.weight && <th className="text-right">Est. weight</th>}
            <th className="text-right">Fee</th>
            <th>Status</th>
            {show.payment && <th>Payment</th>}
            <th />
          </tr>
        </thead>
        <tbody>
          {items.map((r) => {
            const est = r.items.reduce((s, i) => s + (i.estimatedWeight || 0), 0);
            return (
              <tr key={r._id} className="hover">
                <td>
                  <Link href={`${basePath}/${r._id}`} className="font-mono text-xs font-semibold text-primary">
                    {r.requestNo}
                  </Link>
                  <p className="text-xs text-base-content/50">{fmtDate(r.createdAt)}</p>
                </td>
                {show.customer && (
                  <td>
                    <p className="text-sm font-medium">{r.customer?.name}</p>
                    <p className="text-xs text-base-content/50">{r.customer?.phone}</p>
                  </td>
                )}
                <td className="max-w-44">
                  <div className="flex flex-wrap gap-1">
                    {r.items.map((i) => (
                      <span key={i._id} className="badge badge-ghost badge-sm">
                        {i.name}
                      </span>
                    ))}
                  </div>
                </td>
                {show.address && (
                  <td className="max-w-48 text-sm">
                    <p className="truncate">{r.pickup?.address}</p>
                    <p className="text-xs text-base-content/50">
                      {r.pickup?.areaName}, {r.pickup?.city}
                    </p>
                  </td>
                )}
                <td className="whitespace-nowrap text-sm">
                  {fmtDate(r.schedule?.date || r.pickup?.preferredDate)}
                  <p className="text-xs text-base-content/50">{r.schedule?.date ? "confirmed" : "preferred"}</p>
                </td>
                {show.weight && <td className="text-right text-sm">{kg(est)}</td>}
                <td className="whitespace-nowrap text-right text-sm">
                  {taka(r.finalFee ?? r.estimatedFee)}
                  <p className="text-xs text-base-content/50">{r.finalFee != null ? "final" : "estimated"}</p>
                </td>
                <td>
                  <StatusBadge status={r.status} />
                </td>
                {show.payment && (
                  <td>
                    <StatusBadge status={r.paymentStatus} />
                  </td>
                )}
                <td>
                  <Link href={`${basePath}/${r._id}`} className="btn btn-ghost btn-xs gap-1">
                    <Eye className="h-3.5 w-3.5" /> View
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
