import PageHero from "@/components/PageHero";

export const metadata = { title: "Terms and Conditions" };

const SECTIONS = [
  ["Accounts", "Public registration creates a customer account only. Operator accounts are created by the admin. You are responsible for keeping your password safe."],
  ["Collection requests", "Estimated weights are used for planning only. The final fee is calculated from the actual weight recorded by the operator multiplied by the price per kg saved in your request."],
  ["Cancellation", "Requests can be cancelled while Requested, Approved or Scheduled. After collection starts, cancellation is not possible."],
  ["Payments", "Payments are processed by Stripe. A request is marked paid only after the payment is verified with the gateway. Failed or cancelled payments can be retried."],
  ["Prohibited items", "Medical, explosive, radioactive and other hazardous waste are not accepted unless a category explicitly allows it."],
  ["Liability", "We do our best to recycle every recyclable kilogram, but recycling outcomes depend on the quality of sorted material."],
];

export default function TermsPage() {
  return (
    <>
      <PageHero eyebrow="Legal" title="Terms and Conditions" text="Please read these terms before using EcoCollect." />
      <section className="section">
        <div className="container-x max-w-3xl space-y-8">
          {SECTIONS.map(([h, p], i) => (
            <div key={h}>
              <h2 className="font-display text-2xl font-semibold">
                {i + 1}. {h}
              </h2>
              <p className="mt-2 leading-relaxed text-base-content/75">{p}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
