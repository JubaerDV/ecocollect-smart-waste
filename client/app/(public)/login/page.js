import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { ROLE_HOME } from "@/lib/constants";
import AuthShell from "@/components/auth/AuthShell";
import LoginForm from "@/components/auth/LoginForm";

export const metadata = { title: "Login" };

export default async function LoginPage({ searchParams }) {
  const session = await getSession();
  if (session?.user) redirect(ROLE_HOME[session.user.role || "customer"]);
  const sp = await searchParams;
  return (
    <AuthShell title="Welcome back" subtitle="Log in to request pickups, pay fees and track your recycling.">
      <LoginForm next={typeof sp?.redirect === "string" ? sp.redirect : ""} googleEnabled={Boolean(process.env.GOOGLE_CLIENT_ID)} />
    </AuthShell>
  );
}
