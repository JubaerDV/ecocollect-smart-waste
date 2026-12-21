import Link from "next/link";
import ErrorScreen, { BinIllustration } from "@/components/ErrorScreen";

export const metadata = { title: "Unauthorized" };

export default function Unauthorized() {
  return (
    <ErrorScreen
      code="401"
      title="Please sign in"
      illustration={<BinIllustration />}
      text="Your session has expired, you are not logged in, or your account has been deactivated. Please log in again to continue."
    >
      <Link href="/login" className="btn btn-primary">
        Login
      </Link>
      <Link href="/register" className="btn btn-ghost">
        Create account
      </Link>
    </ErrorScreen>
  );
}
