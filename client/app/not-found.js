import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import ErrorScreen, { BinIllustration } from "@/components/ErrorScreen";
import Link from "next/link";

export const metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col">
      <Navbar />
      <main className="flex-1">
        <ErrorScreen code="404" title="This page was recycled" illustration={<BinIllustration />} text="We couldn't find the page you're looking for. It may have been moved or never existed.">
          <Link href="/" className="btn btn-primary">
            Back to home
          </Link>
          <Link href="/waste-categories" className="btn btn-ghost">
            Browse categories
          </Link>
        </ErrorScreen>
      </main>
      <Footer />
    </div>
  );
}
