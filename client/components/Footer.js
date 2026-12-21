"use client";
import Link from "next/link";
import { useEffect, useState } from "react";
import { Mail, Phone, MapPin } from "lucide-react";
import Logo from "./Logo";
import { XIcon, FacebookIcon, LinkedinIcon, InstagramIcon, YoutubeIcon } from "./SocialIcons";
import { api } from "@/lib/api";

export default function Footer() {
  const [cats, setCats] = useState(null); // null = loading
  useEffect(() => {
    api("/api/public/categories", { auth: false, query: { limit: 6 } })
      .then(setCats)
      .catch(() => setCats([]));
  }, []);

  const socials = [
    { href: "https://facebook.com", label: "Facebook", Icon: FacebookIcon },
    { href: "https://x.com", label: "X", Icon: XIcon },
    { href: "https://linkedin.com", label: "LinkedIn", Icon: LinkedinIcon },
    { href: "https://instagram.com", label: "Instagram", Icon: InstagramIcon },
    { href: "https://youtube.com", label: "YouTube", Icon: YoutubeIcon },
  ];

  return (
    <footer className="bg-neutral text-neutral-content">
      <div className="bg-grain">
        <div className="container-x grid gap-10 py-14 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <Logo light />
            <p className="mt-4 text-sm leading-relaxed text-neutral-content/70">
              EcoCollect connects households and businesses with trained collection operators, charges fairly by actual weight and makes sure your waste
              is sorted and recycled — not dumped.
            </p>
            <div className="mt-5 flex gap-2">
              {socials.map(({ href, label, Icon }) => (
                <a key={label} href={href} target="_blank" rel="noreferrer" aria-label={label} className="grid h-9 w-9 place-items-center rounded-full bg-white/10 transition hover:bg-accent hover:text-accent-content">
                  <Icon className="h-4 w-4" />
                </a>
              ))}
            </div>
          </div>

          <div>
            <h4 className="mb-4 font-semibold text-white">Quick links</h4>
            <ul className="space-y-2 text-sm text-neutral-content/70">
              {[
                ["/", "Home"],
                ["/about", "About Us"],
                ["/services", "Our Services"],
                ["/waste-categories", "Waste Categories"],
                ["/dashboard/request-pickup", "Request Pickup"],
                ["/login", "Login"],
              ].map(([href, label]) => (
                <li key={href}>
                  <Link href={href} className="hover:text-accent">
                    {label}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="mb-4 font-semibold text-white">Waste categories</h4>
            <ul className="space-y-2 text-sm text-neutral-content/70">
              {cats === null && <li>Loading categories...</li>}
              {cats?.length === 0 && (
                <li>
                  <Link href="/waste-categories" className="hover:text-accent">
                    View all categories
                  </Link>
                </li>
              )}
              {(cats || []).map((c) => (
                <li key={c._id}>
                  <Link href={`/waste-categories?c=${c.slug}`} className="hover:text-accent">
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h4 className="mb-4 font-semibold text-white">Contact</h4>
            <ul className="space-y-3 text-sm text-neutral-content/70">
              <li className="flex gap-2">
                <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-accent" /> Daffodil Smart City, Birulia, Savar, Dhaka-1216
              </li>
              <li className="flex gap-2">
                <Mail className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <a href="mailto:support@ecocollect.com" className="hover:text-accent">
                  support@ecocollect.com
                </a>
              </li>
              <li className="flex gap-2">
                <Phone className="mt-0.5 h-4 w-4 shrink-0 text-accent" />
                <a href="tel:+8801700000000" className="hover:text-accent">
                  +880 1700-000000
                </a>
              </li>
              <li className="text-xs">Support hours: Sat – Thu, 8 AM – 8 PM</li>
            </ul>
          </div>
        </div>
        <div className="border-t border-white/10">
          <div className="container-x flex flex-col items-center justify-between gap-3 py-5 text-xs text-neutral-content/60 sm:flex-row">
            <p>© {new Date().getFullYear()} EcoCollect. All rights reserved.</p>
            <div className="flex gap-4">
              <Link href="/privacy" className="hover:text-accent">
                Privacy Policy
              </Link>
              <Link href="/terms" className="hover:text-accent">
                Terms &amp; Conditions
              </Link>
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
}
