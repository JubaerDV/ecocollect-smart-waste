import Link from "next/link";
import { Target, Eye, HeartHandshake, Users, Truck, Recycle } from "lucide-react";
import PageHero from "@/components/PageHero";

export const metadata = { title: "About Us" };

const VALUES = [
  { icon: Target, title: "Our mission", text: "Make responsible waste disposal as easy as ordering food — and make sure what we collect actually gets recycled." },
  { icon: Eye, title: "Our vision", text: "Cleaner cities in Bangladesh where recyclable material is treated as a resource, not rubbish thrown in rivers and drains." },
  { icon: HeartHandshake, title: "Our promise", text: "Transparent pricing, verified operators and an honest recycling report for every single pickup." },
];

const ROLES = [
  { icon: Users, title: "Customers", text: "Households and businesses request pickups, track progress, pay online and see their recycling impact." },
  { icon: Truck, title: "Operators", text: "Trained collectors assigned by admin who schedule pickups, weigh waste and record sorting and recycling." },
  { icon: Recycle, title: "Admin team", text: "Manages categories, prices, service areas, operators and approves every collection request." },
];

export default function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="About us"
        title="We are fixing the last mile of recycling"
        text="EcoCollect started as a university project with a simple question: why is it so hard to give recyclable waste to someone who will actually recycle it?"
      />
      <section className="section">
        <div className="container-x grid gap-6 md:grid-cols-3">
          {VALUES.map((v) => (
            <div key={v.title} className="card-soft h-full p-7">
              <v.icon className="h-8 w-8 text-primary" />
              <h2 className="mt-4 font-display text-2xl font-semibold">{v.title}</h2>
              <p className="mt-2 text-base-content/70">{v.text}</p>
            </div>
          ))}
        </div>
      </section>
      <section className="section bg-base-200/60">
        <div className="container-x grid items-center gap-12 lg:grid-cols-2">
          <div>
            <h2 className="h-section">One platform, three kinds of people working together</h2>
            <p className="mt-4 text-base-content/70">
              Every request flows from customer to admin to operator and back. Each person sees only what they need and every status change is recorded in a
              timeline, so nothing gets lost between a phone call and a notebook.
            </p>
            <Link href="/register" className="btn btn-primary mt-6">
              Join as a customer
            </Link>
          </div>
          <div className="grid gap-4">
            {ROLES.map((r) => (
              <div key={r.title} className="card-soft flex items-start gap-4 p-5">
                <span className="grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-accent text-accent-content">
                  <r.icon className="h-6 w-6" />
                </span>
                <div>
                  <h3 className="font-display text-lg font-semibold">{r.title}</h3>
                  <p className="text-sm text-base-content/70">{r.text}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
