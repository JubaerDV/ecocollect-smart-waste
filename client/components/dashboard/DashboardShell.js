"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard, PlusCircle, ClipboardList, CreditCard, UserCircle, Truck, Recycle, Tags, Users, MapPin, Factory, Home, Menu, UsersRound,
} from "lucide-react";
import Logo from "@/components/Logo";
import { UserMenu } from "@/components/Navbar";
import NotificationBell from "./NotificationBell";

const NAV = {
  customer: [
    { href: "/dashboard", label: "Overview", icon: LayoutDashboard, exact: true },
    { href: "/dashboard/request-pickup", label: "Request Pickup", icon: PlusCircle },
    { href: "/dashboard/requests", label: "My Requests", icon: ClipboardList },
    { href: "/dashboard/payments", label: "Payment History", icon: CreditCard },
    { href: "/dashboard/profile", label: "Profile", icon: UserCircle },
  ],
  operator: [
    { href: "/operator/dashboard", label: "Overview", icon: LayoutDashboard },
    { href: "/operator/requests", label: "Assigned Requests", icon: Truck },
    { href: "/operator/recycling", label: "Sorting & Recycling", icon: Recycle },
    { href: "/operator/profile", label: "Profile", icon: UserCircle },
  ],
  admin: [
    { href: "/admin/dashboard", label: "Overview", icon: LayoutDashboard },
    { href: "/admin/requests", label: "Collection Requests", icon: ClipboardList },
    { href: "/admin/categories", label: "Waste Categories", icon: Tags },
    { href: "/admin/operators", label: "Operators", icon: Users },
    { href: "/admin/customers", label: "Customers", icon: UsersRound },
    { href: "/admin/areas", label: "Service Areas", icon: MapPin },
    { href: "/admin/recycling-centers", label: "Recycling Centers", icon: Factory },
    { href: "/admin/payments", label: "Payments", icon: CreditCard },
    { href: "/admin/profile", label: "Profile", icon: UserCircle },
  ],
};

const TITLES = { customer: "Customer", operator: "Operator", admin: "Admin" };

export default function DashboardShell({ role, user, children }) {
  const pathname = usePathname();
  const items = NAV[role];
  const isActive = (it) => (it.exact ? pathname === it.href : pathname === it.href || pathname.startsWith(it.href + "/"));

  return (
    <div className="drawer lg:drawer-open">
      <input id="dash-drawer" type="checkbox" className="drawer-toggle" />
      <div className="drawer-content flex min-h-screen min-w-0 flex-col bg-base-200/50">
        {/* top bar */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-base-300 bg-base-100/90 px-4 backdrop-blur sm:px-6">
          <div className="flex items-center gap-2">
            <label htmlFor="dash-drawer" className="btn btn-ghost btn-square btn-sm lg:hidden" aria-label="Open menu">
              <Menu className="h-5 w-5" />
            </label>
            <div className="lg:hidden">
              <Logo />
            </div>
            <p className="hidden text-sm text-base-content/60 lg:block">
              {TITLES[role]} panel · <span className="font-medium text-base-content">Hello, {user.name?.split(" ")[0]} 👋</span>
            </p>
          </div>
          <div className="flex items-center gap-1">
            <Link href="/" className="btn btn-ghost btn-sm btn-square" title="Website home">
              <Home className="h-5 w-5" />
            </Link>
            <NotificationBell />
            <UserMenu user={{ ...user, role }} />
          </div>
        </header>
        <main className="w-full flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>

      {/* sidebar */}
      <div className="drawer-side z-40">
        <label htmlFor="dash-drawer" aria-label="close sidebar" className="drawer-overlay" />
        <aside className="flex min-h-full w-72 flex-col bg-neutral text-neutral-content">
          <div className="flex h-16 items-center px-6">
            <Logo light />
          </div>
          <div className="px-4">
            <span className="badge badge-accent badge-sm font-semibold capitalize">{role} dashboard</span>
          </div>
          <ul className="menu mt-4 w-full flex-1 gap-1 px-3">
            {items.map((it) => (
              <li key={it.href}>
                <Link
                  href={it.href}
                  onClick={() => {
                    const cb = document.getElementById("dash-drawer");
                    if (cb) cb.checked = false;
                  }}
                  className={`rounded-xl py-2.5 ${isActive(it) ? "bg-accent font-semibold text-accent-content" : "text-neutral-content/80 hover:bg-white/10"}`}
                >
                  <it.icon className="h-5 w-5" /> {it.label}
                </Link>
              </li>
            ))}
          </ul>
          <div className="m-4 rounded-2xl bg-white/5 p-4">
            <p className="truncate text-sm font-semibold">{user.name}</p>
            <p className="truncate text-xs text-neutral-content/60">{user.email}</p>
          </div>
        </aside>
      </div>
    </div>
  );
}
