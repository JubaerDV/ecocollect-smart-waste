import "server-only";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "./auth";
import { ROLE_HOME } from "./constants";

export async function getSession() {
  try {
    return await auth.api.getSession({ headers: await headers() });
  } catch (error) {
    console.error("[EcoCollect Auth] getSession failed:", error);
    return null;
  }
}

/**
 * Use in dashboard layouts (server side):
 *  - not logged in  → /login
 *  - wrong role     → /access-denied
 */
export async function requireRole(role, from = "/") {
  const session = await getSession();
  if (!session?.user) redirect(`/login?redirect=${encodeURIComponent(from)}`);
  if (session.user.isActive === false) redirect("/unauthorized");
  const userRole = session.user.role || "customer";
  if (userRole !== role) redirect(`/access-denied?need=${role}&home=${encodeURIComponent(ROLE_HOME[userRole] || "/")}`);
  return session;
}
