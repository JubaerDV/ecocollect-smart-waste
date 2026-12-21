import { requireRole } from "@/lib/session";
import DashboardShell from "@/components/dashboard/DashboardShell";

export const dynamic = "force-dynamic";

export default async function CustomerLayout({ children }) {
  const session = await requireRole("customer", "/dashboard");
  const { name, email, image, phone } = session.user;
  return (
    <DashboardShell role="customer" user={{ name, email, image, phone }}>
      {children}
    </DashboardShell>
  );
}
