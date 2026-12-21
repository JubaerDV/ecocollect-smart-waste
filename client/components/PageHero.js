import { Leaf } from "lucide-react";

export default function PageHero({ eyebrow, title, text }) {
  return (
    <section className="relative overflow-hidden border-b border-base-300 bg-base-200/60">
      <div className="pointer-events-none absolute -right-24 -top-24 h-72 w-72 rounded-full bg-accent/30 blur-3xl" />
      <div className="container-x relative py-14 md:py-20">
        <span className="eyebrow">
          <Leaf className="h-3.5 w-3.5" /> {eyebrow}
        </span>
        <h1 className="mt-4 max-w-3xl font-display text-4xl font-semibold text-neutral md:text-5xl">{title}</h1>
        {text && <p className="mt-4 max-w-2xl text-lg text-base-content/70">{text}</p>}
      </div>
    </section>
  );
}
