"use client";
import Link from "next/link";
import { Suspense, useEffect, useRef, useState } from "react";
import { useSearchParams } from "next/navigation";
import { CheckCircle2, XCircle, Clock } from "lucide-react";
import { api } from "@/lib/api";
import { taka } from "@/lib/constants";

function Result() {
  const params = useSearchParams();
  const sessionId = params.get("session_id");
  const cancelled = params.get("cancelled") === "1";
  const requestId = params.get("request");
  const [state, setState] = useState({ status: "loading" });
  const ran = useRef(false);

  useEffect(() => {
    if (ran.current) return;
    ran.current = true;
    (async () => {
      try {
        if (cancelled && requestId) {
          const res = await api("/api/payments/cancel", { method: "POST", body: { requestId } });
          setState({ status: res.state === "PAID" ? "PAID" : "CANCELLED", requestId });
          return;
        }
        if (!sessionId) return setState({ status: "ERROR", message: "Missing payment session." });
        // the page itself never decides — the backend verifies with Stripe
        let res = await api("/api/payments/verify", { method: "POST", body: { sessionId } });
        for (let i = 0; i < 4 && res.state === "PENDING"; i++) {
          await new Promise((r) => setTimeout(r, 2000));
          res = await api("/api/payments/verify", { method: "POST", body: { sessionId } });
        }
        setState({ status: res.state, payment: res.payment, requestId: res.payment?.request });
      } catch (e) {
        setState({ status: "ERROR", message: e.message });
      }
    })();
  }, [sessionId, cancelled, requestId]);

  const s = state.status;
  if (s === "loading")
    return (
      <div className="card-soft mx-auto max-w-md p-10 text-center">
        <span className="loading loading-spinner loading-lg text-primary" />
        <p className="mt-4 font-semibold">Verifying your payment with the gateway...</p>
        <p className="text-sm text-base-content/60">Please don&apos;t close this page.</p>
      </div>
    );

  const ok = s === "PAID";
  const pending = s === "PENDING";
  const Icon = ok ? CheckCircle2 : pending ? Clock : XCircle;
  const title = ok ? "Payment successful" : pending ? "Payment is processing" : s === "CANCELLED" ? "Payment cancelled" : s === "DUPLICATE" ? "Already paid" : "Payment failed";
  const text = ok
    ? `We verified your payment of ${taka(state.payment?.amount)}. Your request is now PAID.`
    : pending
      ? "Stripe has not confirmed the payment yet. Refresh in a minute."
      : s === "DUPLICATE"
        ? "This request was already paid. The extra payment will be refunded by the admin."
        : state.message || "No money was taken for this attempt. You can try again from the request page.";

  return (
    <div className="card-soft mx-auto max-w-md p-10 text-center">
      <div className={`mx-auto grid h-16 w-16 place-items-center rounded-full ${ok ? "bg-success/15 text-success" : pending ? "bg-warning/15 text-warning" : "bg-error/10 text-error"}`}>
        <Icon className="h-9 w-9" />
      </div>
      <h1 className="mt-4 font-display text-2xl font-semibold">{title}</h1>
      <p className="mt-2 text-base-content/70">{text}</p>
      {state.payment?.transactionId && <p className="mt-2 break-all font-mono text-xs text-base-content/50">Transaction: {state.payment.transactionId}</p>}
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        {state.requestId && (
          <Link href={`/dashboard/requests/${state.requestId}`} className="btn btn-primary">
            {ok ? "View request" : "Back to request / retry"}
          </Link>
        )}
        <Link href="/dashboard/payments" className="btn btn-ghost">
          Payment history
        </Link>
      </div>
    </div>
  );
}

export default function PaymentResultPage() {
  return (
    <div className="py-10">
      <Suspense fallback={<span className="loading loading-spinner" />}>
        <Result />
      </Suspense>
    </div>
  );
}
