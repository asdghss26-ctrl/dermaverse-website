import type { Metadata } from "next";
import { clinic } from "@/data/clinic";
import { services } from "@/data/services";
import { Section } from "@/components/ui/Section";
import { Button } from "@/components/ui/Button";
import {
  ServicesExplorer,
  type CategoryBanner,
} from "@/components/services/ServicesExplorer";
import { Phone } from "lucide-react";

export const metadata: Metadata = {
  title: "Services",
  description: `Explore dermatology services at ${clinic.fullName}: skin care, hair and scalp care, and laser treatments in Adyar, Chennai.`,
  openGraph: {
    title: `Services | ${clinic.fullName}`,
    description: `Explore dermatology services at ${clinic.fullName}: skin care, hair and scalp care, and laser treatments in Adyar, Chennai.`,
    url: "/services",
    siteName: clinic.fullName,
    locale: "en_IN",
    type: "website",
  },
};

const categoryBanners: CategoryBanner[] = [
  {
    id: "skin",
    label: "SKIN",
    description:
      "Acne, pigmentation, anti-ageing, paediatric care and dermatosurgery — tailored with clinical precision.",
    image: "/images/hero/skin.webp",
  },
  {
    id: "hair",
    label: "HAIR",
    description:
      "Targeted care for hair loss, thinning and scalp conditions with personalised treatment plans.",
    image: "/images/hero/microneedling-hairline.webp",
  },
  {
    id: "laser",
    label: "LASER",
    description:
      "Energy-based laser therapies for pigmentation, hair reduction, rejuvenation and skin concerns.",
    image: "/images/hero/carbon-laser-facial.webp",
  },
];

const explorerServices = services.map(
  ({ slug, category, title, shortDescription, image }) => ({
    slug,
    category,
    title,
    shortDescription,
    image,
  })
);

export default function ServicesPage() {
  return (
    <>
      <Section background="cream" className="pt-6 pb-8 md:pt-12 md:pb-8">
        <div className="text-center max-w-2xl mx-auto">
          <p className="eyebrow mb-3 md:mb-4 text-sand-strong fade-in">
            Our practice
          </p>
          <h1 className="display-lg text-brown mb-2 md:mb-3 fade-in-delay">
            Our Services
          </h1>
          <p className="text-brown leading-relaxed text-base md:text-lg fade-in-delay">
            Personalised dermatological care across skin health, hair and scalp
            care, and laser treatments, each plan tailored to your needs.
          </p>
        </div>
      </Section>

      <ServicesExplorer services={explorerServices} categories={categoryBanners} />

      <Section background="olive" ariaLabel="Book a consultation">
        <div className="text-center max-w-lg mx-auto pb-[calc(56px+env(safe-area-inset-bottom))] md:pb-0">
          <p className="eyebrow mb-3 text-taupe">Your skin journey starts here</p>
          <h2 className="display-md text-taupe mb-3">Ready to Book?</h2>
          <p className="text-taupe/80 mb-6 leading-relaxed">
            Schedule a consultation with {clinic.doctor.shortName} to discuss your
            concerns and explore a personalised treatment plan.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <Button href="/appointment" variant="primary-on-dark" size="lg">
              Book Consultation
            </Button>
            <Button
              href={clinic.phone.href}
              variant="secondary-on-dark"
              size="lg"
            >
              <Phone className="h-5 w-5" />
              Call Clinic
            </Button>
          </div>
        </div>
      </Section>
    </>
  );
}
