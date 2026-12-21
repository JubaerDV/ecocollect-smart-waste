import PageHero from "@/components/PageHero";

export const metadata = { title: "Privacy Policy" };

const SECTIONS = [
  ["Information we collect", "Your name, email, phone number, pickup addresses, collection requests, uploaded waste images and payment records (amount, status and transaction id). Card details are handled by Stripe and never stored by us."],
  ["How we use it", "To schedule and complete pickups, calculate fees, process payments, send in-app notifications and produce anonymous platform statistics."],
  ["Who can see it", "Admins see all requests. An operator only sees requests assigned to them. Customers only see their own records."],
  ["Security", "Passwords are hashed by Better Auth. API requests are protected with short-lived signed tokens and role-based access control."],
  ["AI assistant", "Messages you send to EcoBot are sent to Google Gemini to generate a reply. The assistant cannot see your account data."],
  ["Your choices", "You can update your profile any time from your dashboard. Contact support@ecocollect.com to delete your account."],
];

export default function PrivacyPage() {
  return (
    <>
      <PageHero eyebrow="Legal" title="Privacy Policy" text="Last updated: December 2026" />
      <section className="section">
        <div className="container-x max-w-3xl space-y-8">
          {SECTIONS.map(([h, p]) => (
            <div key={h}>
              <h2 className="font-display text-2xl font-semibold">{h}</h2>
              <p className="mt-2 leading-relaxed text-base-content/75">{p}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
