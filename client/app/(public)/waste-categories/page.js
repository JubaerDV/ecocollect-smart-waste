import { Suspense } from "react";
import PageHero from "@/components/PageHero";
import CategoriesContent from "./CategoriesContent";
import { CardGridSkeleton } from "@/components/ui";

export const metadata = { title: "Waste Categories" };

export default function WasteCategoriesPage() {
  return (
    <>
      <PageHero
        eyebrow="Waste categories"
        title="What can we collect from you?"
        text="All categories below are active right now. Prices are per kilogram — your final fee is based on the actual collected weight."
      />
      <section className="section">
        <div className="container-x">
          <Suspense fallback={<CardGridSkeleton />}>
            <CategoriesContent />
          </Suspense>
        </div>
      </section>
    </>
  );
}
