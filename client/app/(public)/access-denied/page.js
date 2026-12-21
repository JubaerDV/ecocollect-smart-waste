import Link from "next/link";
import ErrorScreen, { BinIllustration } from "@/components/ErrorScreen";

export const metadata = { title: "Access denied" };

export default async function AccessDenied({ searchParams }) {
  const sp = await searchParams;
  const home = typeof sp?.home === "string" && sp.home.startsWith("/") ? sp.home : "/";
  return (
    <ErrorScreen
      code="403"
      title="Access denied"
      illustration={<BinIllustration />}
      text={`Your account does not have permission to open this page${sp?.need ? ` (requires ${sp.need} role)` : ""}.`}
    >
      <Link href={home} className="btn btn-primary">
        Go to my dashboard
      </Link>
      <Link href="/" className="btn btn-ghost">
        Home
      </Link>
    </ErrorScreen>
  );
}
