"use client";
import { useEffect } from "react";
import Link from "next/link";
import ErrorScreen, { BinIllustration } from "@/components/ErrorScreen";

// Custom 500 page (any unexpected error while rendering)
export default function Error({ error, reset }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <ErrorScreen code="500" title="Something went wrong" illustration={<BinIllustration />} text="An unexpected error happened on our side. Please try again — if it keeps happening, contact support.">
      <button className="btn btn-primary" onClick={() => reset()}>
        Try again
      </button>
      <Link href="/" className="btn btn-ghost">
        Home
      </Link>
    </ErrorScreen>
  );
}
