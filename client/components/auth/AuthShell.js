import { Recycle, Scale, ShieldCheck } from "lucide-react";

export default function AuthShell({ title, subtitle, children }) {
  return (
    <section className="container-x grid min-h-[calc(100vh-4rem)] items-center gap-10 py-10 lg:grid-cols-2">
      <div className="relative hidden overflow-hidden rounded-3xl bg-neutral p-10 text-neutral-content lg:block">
        <div className="bg-grain absolute inset-0" />
        <div className="relative">
          <h2 className="font-display text-4xl font-semibold leading-tight text-white">
            Less landfill.
            <br />
            <span className="text-accent">More second lives.</span>
          </h2>
          <p className="mt-4 max-w-sm text-neutral-content/70">Join the households and businesses in Bangladesh that recycle the easy way.</p>
          <ul className="mt-10 space-y-5">
            {[
              [Scale, "Pay only for the actual weight collected"],
              [ShieldCheck, "Verified operators, secure online payment"],
              [Recycle, "See exactly how much was recycled"],
            ].map(([Icon, t]) => (
              <li key={t} className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 text-accent">
                  <Icon className="h-5 w-5" />
                </span>
                {t}
              </li>
            ))}
          </ul>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/hero-banner.svg" alt="" className="mt-10 w-full rounded-2xl opacity-90" />
        </div>
      </div>
      <div className="mx-auto w-full max-w-md">
        <h1 className="font-display text-3xl font-semibold text-neutral">{title}</h1>
        <p className="mt-2 text-base-content/65">{subtitle}</p>
        <div className="mt-8">{children}</div>
      </div>
    </section>
  );
}
