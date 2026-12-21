import Link from "next/link";

export function LogoMark({ className = "h-9 w-9" }) {
  return (
    <svg viewBox="0 0 64 64" className={className} aria-hidden="true">
      <rect width="64" height="64" rx="16" fill="#136f4a" />
      <path d="M20 40c0-12 9-20 25-21-1 15-9 25-21 25-2 0-3 0-4-1l7-8-9 5z" fill="#c3e55a" />
    </svg>
  );
}

export default function Logo({ light = false, href = "/" }) {
  return (
    <Link href={href} className="flex items-center gap-2.5" aria-label="EcoCollect home">
      <LogoMark />
      <span className={`font-display text-xl font-semibold leading-none ${light ? "text-white" : "text-neutral"}`}>
        Eco<span className={light ? "text-accent" : "text-primary"}>Collect</span>
      </span>
    </Link>
  );
}
