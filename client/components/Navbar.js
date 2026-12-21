"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Menu, X, LayoutDashboard, User, LogOut, ChevronDown } from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import Logo from "./Logo";
import { useSession, signOut } from "@/lib/auth-client";
import { clearToken } from "@/lib/api";
import { ROLE_HOME, ROLE_PROFILE } from "@/lib/constants";

const LINKS = [
  { href: "/", label: "Home" },
  { href: "/about", label: "About Us" },
  { href: "/services", label: "Services" },
  { href: "/waste-categories", label: "Categories" },
];

export function Avatar({ user, size = "h-9 w-9" }) {
  const initials = (user?.name || "U")
    .split(" ")
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();
  return user?.image ? (
    // eslint-disable-next-line @next/next/no-img-element
    <img src={user.image} alt={user.name} className={`${size} rounded-full object-cover ring-2 ring-primary/20`} />
  ) : (
    <span className={`${size} grid place-items-center rounded-full bg-primary text-sm font-semibold text-primary-content`}>{initials}</span>
  );
}

export function UserMenu({ user }) {
  const router = useRouter();
  const role = user?.role || "customer";
  async function logout() {
    clearToken();
    await signOut();
    router.push("/");
    router.refresh();
  }
  return (
    <div className="dropdown dropdown-end">
      <div tabIndex={0} role="button" className="flex items-center gap-2 rounded-full p-1 pr-2 hover:bg-base-200">
        <Avatar user={user} />
        <span className="hidden max-w-28 truncate text-sm font-medium lg:inline">{user?.name}</span>
        <ChevronDown className="hidden h-4 w-4 opacity-60 lg:inline" />
      </div>
      <ul tabIndex={0} className="menu dropdown-content z-50 mt-3 w-60 rounded-box border border-base-300 bg-base-100 p-2 shadow-lg">
        <li className="menu-title">
          <span className="truncate text-base-content">{user?.name}</span>
          <span className="truncate text-xs font-normal">{user?.email}</span>
          <span className="badge badge-sm badge-primary mt-1 capitalize">{role}</span>
        </li>
        <li>
          <Link href={ROLE_HOME[role]}>
            <LayoutDashboard className="h-4 w-4" /> Dashboard
          </Link>
        </li>
        <li>
          <Link href={ROLE_PROFILE[role]}>
            <User className="h-4 w-4" /> Profile
          </Link>
        </li>
        <li>
          <button onClick={logout} className="text-error">
            <LogOut className="h-4 w-4" /> Logout
          </button>
        </li>
      </ul>
    </div>
  );
}

export default function Navbar() {
  const pathname = usePathname();
  const { data: session, isPending } = useSession();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const user = session?.user;

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener("scroll", onScroll);
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  useEffect(() => setOpen(false), [pathname]);

  const isActive = (href) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className={`sticky top-0 z-40 transition-all ${scrolled ? "border-b border-base-300 bg-base-100/90 backdrop-blur" : "bg-transparent"}`}>
      <nav className="container-x flex h-16 items-center justify-between gap-4">
        <Logo />

        <ul className="hidden items-center gap-1 md:flex">
          {LINKS.map((l) => (
            <li key={l.href}>
              <Link
                href={l.href}
                className={`relative rounded-lg px-3 py-2 text-sm font-medium transition hover:text-primary ${isActive(l.href) ? "text-primary" : "text-base-content/75"}`}
              >
                {l.label}
                {isActive(l.href) && <motion.span layoutId="nav-underline" className="absolute inset-x-3 -bottom-0.5 h-0.5 rounded bg-primary" />}
              </Link>
            </li>
          ))}
          {user && (
            <li>
              <Link href={ROLE_HOME[user.role || "customer"]} className="rounded-lg px-3 py-2 text-sm font-medium text-base-content/75 hover:text-primary">
                Dashboard
              </Link>
            </li>
          )}
        </ul>

        <div className="flex items-center gap-2">
          {isPending ? (
            <div className="skeleton h-9 w-24 rounded-full" />
          ) : user ? (
            <UserMenu user={user} />
          ) : (
            <div className="hidden items-center gap-2 sm:flex">
              <Link href="/login" className="btn btn-ghost btn-sm">
                Login
              </Link>
              <Link href="/register" className="btn btn-primary btn-sm">
                Register
              </Link>
            </div>
          )}
          <button className="btn btn-ghost btn-square btn-sm md:hidden" onClick={() => setOpen((o) => !o)} aria-label="Toggle menu">
            {open ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </nav>

      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ height: 0, opacity: 0 }}
            animate={{ height: "auto", opacity: 1 }}
            exit={{ height: 0, opacity: 0 }}
            className="overflow-hidden border-b border-base-300 bg-base-100 md:hidden"
          >
            <ul className="container-x flex flex-col gap-1 py-3">
              {LINKS.map((l) => (
                <li key={l.href}>
                  <Link href={l.href} className={`block rounded-lg px-3 py-2 font-medium ${isActive(l.href) ? "bg-primary/10 text-primary" : ""}`}>
                    {l.label}
                  </Link>
                </li>
              ))}
              {user ? (
                <li>
                  <Link href={ROLE_HOME[user.role || "customer"]} className="block rounded-lg px-3 py-2 font-medium">
                    Dashboard
                  </Link>
                </li>
              ) : (
                <li className="mt-2 grid grid-cols-2 gap-2">
                  <Link href="/login" className="btn btn-outline btn-sm">
                    Login
                  </Link>
                  <Link href="/register" className="btn btn-primary btn-sm">
                    Register
                  </Link>
                </li>
              )}
            </ul>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
