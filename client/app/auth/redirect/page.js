import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { ROLE_HOME } from "@/lib/constants";

// After login (email or Google) everyone lands here and is sent to the right dashboard
export default async function AuthRedirect({ searchParams }) {
  const session = await getSession();
  if (!session?.user) redirect("/login");
  const role = session.user.role || "customer";
  const sp = await searchParams;
  const next = typeof sp?.next === "string" ? sp.next : "";
  const prefix = { customer: "/dashboard", operator: "/operator", admin: "/admin" }[role];
  // only follow "next" if it belongs to the user's own area
  if (next.startsWith("/") && !next.startsWith("//") && next.startsWith(prefix)) redirect(next);
  redirect(ROLE_HOME[role] || "/");
}
