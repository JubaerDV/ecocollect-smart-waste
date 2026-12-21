import { requireRole } from "@/lib/session";
import DashboardShell from "@/components/dashboard/DashboardShell";

export const dynamic = "force-dynamic";

export default async function OperatorLayout({ children }) {
  const session = await requireRole("operator", "/operator/dashboard");
  const { name, email, image, phone } = session.user;
  return (
    <DashboardShell role="operator" user={{ name, email, image, phone }}>
      {children}
    </DashboardShell>
  );
}
