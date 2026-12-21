import Link from "next/link";

export default function ErrorScreen({ code, title, text, children, illustration }) {
  return (
    <div className="flex min-h-[70vh] items-center justify-center px-4 py-16">
      <div className="max-w-lg text-center">
        {illustration}
        <p className="font-display text-7xl font-semibold text-primary/90 md:text-8xl">{code}</p>
        <h1 className="mt-3 font-display text-3xl font-semibold text-neutral">{title}</h1>
        <p className="mt-3 text-base-content/70">{text}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {children || (
            <Link href="/" className="btn btn-primary">
              Back to home
            </Link>
          )}
        </div>
      </div>
    </div>
  );
}

export function BinIllustration() {
  return (
    <svg viewBox="0 0 160 120" className="mx-auto mb-4 h-28 w-36" aria-hidden="true">
      <ellipse cx="80" cy="110" rx="52" ry="6" fill="#e3e2d5" />
      <rect x="46" y="38" width="68" height="70" rx="8" fill="#136f4a" />
      <rect x="40" y="28" width="80" height="12" rx="5" fill="#0f5a3c" transform="rotate(-12 80 34)" />
      <circle cx="68" cy="66" r="4" fill="#c3e55a" />
      <circle cx="92" cy="66" r="4" fill="#c3e55a" />
      <path d="M68 86c6-6 18-6 24 0" stroke="#c3e55a" strokeWidth="4" fill="none" strokeLinecap="round" />
    </svg>
  );
}
