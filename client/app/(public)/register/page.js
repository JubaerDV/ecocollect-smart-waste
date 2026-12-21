import { redirect } from "next/navigation";
import { getSession } from "@/lib/session";
import { ROLE_HOME } from "@/lib/constants";
import AuthShell from "@/components/auth/AuthShell";
import RegisterForm from "@/components/auth/RegisterForm";

export const metadata = { title: "Register" };

export default async function RegisterPage() {
  const session = await getSession();
  if (session?.user) redirect(ROLE_HOME[session.user.role || "customer"]);
  return (
    <AuthShell title="Create your account" subtitle="Free customer account — book your first waste pickup in minutes.">
      <RegisterForm googleEnabled={Boolean(process.env.GOOGLE_CLIENT_ID)} />
    </AuthShell>
  );
}
