"use client";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import { Bell, CheckCheck } from "lucide-react";
import { api } from "@/lib/api";

function timeAgo(d) {
  const s = Math.floor((Date.now() - new Date(d)) / 1000);
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

export default function NotificationBell() {
  const [data, setData] = useState({ items: [], unread: 0 });
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    try {
      setData(await api("/api/notifications", { query: { limit: 8 } }));
    } catch {
      /* ignore */
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
    const t = setInterval(load, 45_000); // simple polling — no websockets needed
    return () => clearInterval(t);
  }, [load]);

  async function readAll() {
    await api("/api/notifications/read-all", { method: "PATCH" }).catch(() => {});
    load();
  }
  async function readOne(n) {
    if (!n.read) api(`/api/notifications/${n._id}/read`, { method: "PATCH" }).then(load).catch(() => {});
  }

  return (
    <div className="dropdown dropdown-end">
      <div tabIndex={0} role="button" className="btn btn-ghost btn-sm btn-square relative" aria-label="Notifications">
        <Bell className="h-5 w-5" />
        {data.unread > 0 && <span className="badge badge-error badge-xs absolute -right-0.5 -top-0.5 h-4 min-w-4 px-1 text-[10px]">{data.unread > 9 ? "9+" : data.unread}</span>}
      </div>
      <div tabIndex={0} className="dropdown-content z-50 mt-3 w-[min(22rem,calc(100vw-2rem))] rounded-box border border-base-300 bg-base-100 shadow-xl">
        <div className="flex items-center justify-between border-b border-base-300 px-4 py-3">
          <p className="font-semibold">Notifications</p>
          {data.unread > 0 && (
            <button className="btn btn-ghost btn-xs gap-1" onClick={readAll}>
              <CheckCheck className="h-3.5 w-3.5" /> Mark all read
            </button>
          )}
        </div>
        <ul className="max-h-96 overflow-y-auto">
          {loading && (
            <li className="space-y-2 p-4">
              <div className="skeleton h-4 w-3/4" />
              <div className="skeleton h-3 w-full" />
            </li>
          )}
          {!loading && data.items.length === 0 && <li className="p-6 text-center text-sm text-base-content/55">No notifications yet</li>}
          {data.items.map((n) => (
            <li key={n._id} className={`border-b border-base-200 last:border-0 ${n.read ? "" : "bg-primary/5"}`}>
              <Link href={n.link || "#"} onClick={() => readOne(n)} className="block px-4 py-3 hover:bg-base-200">
                <div className="flex items-start gap-2">
                  {!n.read && <span className="mt-1.5 h-2 w-2 shrink-0 rounded-full bg-primary" />}
                  <div className="min-w-0">
                    <p className="text-sm font-semibold">{n.title}</p>
                    <p className="text-xs text-base-content/65">{n.message}</p>
                    <p className="mt-1 text-[11px] text-base-content/45">{timeAgo(n.createdAt)}</p>
                  </div>
                </div>
              </Link>
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}
