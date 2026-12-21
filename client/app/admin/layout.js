import { requireRole } from "@/lib/session";
import DashboardShell from "@/components/dashboard/DashboardShell";

export const dynamic = "force-dynamic";

export default async function AdminLayout({ children }) {
  const session = await requireRole("admin", "/admin/dashboard");
  const { name, email, image, phone } = session.user;
  return (
    <DashboardShell role="admin" user={{ name, email, image, phone }}>
      {children}
    </DashboardShell>
  );
}
