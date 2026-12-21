import PageHero from "@/components/PageHero";
import ServicesContent from "./ServicesContent";

export const metadata = { title: "Our Services" };

export default function ServicesPage() {
  return (
    <>
      <PageHero
        eyebrow="Our services"
        title="Waste collection services for homes and businesses"
        text="Every waste category our admin activates becomes a collection service you can book — with a clear price per kilogram."
      />
      <ServicesContent />
    </>
  );
}
