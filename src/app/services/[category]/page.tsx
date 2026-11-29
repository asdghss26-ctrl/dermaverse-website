import type { Metadata } from "next";
import { notFound } from "next/navigation";
import Image from "next/image";
import Link from "next/link";
import { Suspense } from "react";
import { ArrowLeft, Phone } from "lucide-react";
import { clinic } from "@/data/clinic";
import { services, getServiceBySlug } from "@/data/services";
import { Section } from "@/components/ui/Section";
import { Button } from "@/components/ui/Button";
import { TreatmentCard } from "@/components/ui/TreatmentCard";
import { CategoryTreatments } from "@/components/services/CategoryTreatments";
import {
  CATEGORY_SLUGS,
  getCategoryConfig,
  getTreatmentsByCategory,
  normalizeCategory,
  toCategorySlug,
} from "@/lib/serviceCategories";
import styles from "@/components/services/services.module.css";

/** Render blocking so the dynamic route can read params without a Suspense shell. */
export const instant = false;

/** Pre-generate the three categories plus every treatment detail slug. */
export function generateStaticParams() {
  return [
    ...CATEGORY_SLUGS.map((category) => ({ category })),
    ...services.map((service) => ({ category: service.slug })),
  ];
}

export async function generateMetadata({
  params,
}: {
  params: Promise<{ category: string }>;
}): Promise<Metadata> {
  const { category } = await params;
  const config = getCategoryConfig(toCategorySlug(category));

  if (config) {
    return {
      title: config.metaTitle,
      description: config.metaDescription,
    };
  }

  const service = getServiceBySlug(category);
  if (!service) return { title: "Service Not Found" };

  return {
    title: service.title,
    description: service.shortDescription,
    openGraph: {
      title: `${service.title} | ${clinic.fullName}`,
      description: service.shortDescription,
    },
  };
}

export default async function ServicesCategoryPage({
  params,
}: {
  params: Promise<{ category: string }>;
}) {
  const { category } = await params;
  const config = getCategoryConfig(toCategorySlug(category));

  if (config) {
    const treatments = getTreatmentsByCategory(config.slug);

    return (
      <div className={styles.page}>
        <Section background="cream" className="pt-6 pb-6 md:pt-14 md:pb-8">
          <div className={styles.categoryTop}>
            <Link href="/services" className={`${styles.backLink} fade-in`}>
              ← Back to Services
            </Link>

            <div className={`${styles.banner} fade-in-delay`}>
              <Image
                src={config.image}
                alt=""
                fill
                priority
                sizes="(min-width: 768px) 1200px, 100vw"
                className={styles.bannerImage}
              />
              <div className={styles.bannerScrim} aria-hidden="true" />
              <div className={styles.bannerText}>
                <h1 className={styles.bannerTitle}>{config.label}</h1>
                <p className={styles.bannerDescription}>{config.description}</p>
              </div>
            </div>
          </div>
        </Section>

        <Section background="cream" className="pt-0 pb-10 md:pb-14">
          <div className={styles.treatmentsInner}>
            <Suspense fallback={<div className={styles.loading} aria-hidden="true" />}>
              <CategoryTreatments key={config.slug} treatments={treatments} />
            </Suspense>
          </div>
        </Section>

        <Section background="olive" ariaLabel="Book a consultation">
          <div className="text-center max-w-lg mx-auto pb-[calc(56px+env(safe-area-inset-bottom))] md:pb-0">
            <p className="eyebrow mb-3 text-taupe">Your skin journey starts here</p>
            <h2 className="display-md text-taupe mb-3">Ready to Book?</h2>
            <p className="text-taupe/80 mb-6 leading-relaxed">
              Schedule a consultation with {clinic.doctor.shortName} to discuss your concerns and explore a personalised treatment plan.
            </p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Button href="/appointment" variant="primary-on-dark" size="lg">
                Book Consultation
              </Button>
              <Button href={clinic.phone.href} variant="secondary-on-dark" size="lg">
                <Phone className="h-5 w-5" />
                Call Clinic
              </Button>
            </div>
          </div>
        </Section>
      </div>
    );
  }

  const service = getServiceBySlug(category);
  if (!service) notFound();

  const detailCategory = normalizeCategory(service.category);
  const detailCategoryConfig = detailCategory
    ? getCategoryConfig(detailCategory)
    : undefined;
  const detailCategoryHref = detailCategory
    ? `/services/${detailCategory}`
    : "/services";
  const related = services
    .filter(
      (item) =>
        normalizeCategory(item.category) === detailCategory &&
        item.slug !== service.slug
    )
    .slice(0, 3);

  return (
    <div className={styles.page}>
      <Section background="cream" className="pt-6 pb-10 md:pt-12 md:pb-14">
        <div className="max-w-3xl mx-auto">
          <div className={styles.detailHeaderRow}>
            <Link
              href={detailCategoryHref}
              className={styles.detailBackLink}
            >
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              {detailCategoryConfig
                ? `Back to ${detailCategoryConfig.label}`
                : "All services"}
            </Link>

            {detailCategoryConfig && (
              <Link
                href={detailCategoryHref}
                className={styles.detailBadgeLink}
              >
                {detailCategoryConfig.label}
              </Link>
            )}
          </div>

          <h1 className="display-lg text-brown mt-2 mb-4">
            {service.title}
          </h1>
          <p className="text-brown leading-relaxed text-lg">
            {service.shortDescription}
          </p>

          {service.imageUrl && (
            <div className="relative aspect-[16/9] w-full overflow-hidden rounded-md border border-sand shadow-xs mt-8">
              <Image
                src={service.imageUrl}
                alt={service.title}
                fill
                priority
                sizes="(min-width: 1024px) 768px, 100vw"
                className="object-cover"
              />
            </div>
          )}
        </div>
      </Section>

      <Section background="taupe" ariaLabel="What it is">
        <div className="max-w-3xl mx-auto">
          <h2 className="display-md text-brown mb-4">
            What It Is
          </h2>
          <p className="text-brown leading-relaxed">
            {service.whatItIs}
          </p>
        </div>
      </Section>

      <Section background="cream" ariaLabel="Who it suits">
        <div className="max-w-3xl mx-auto">
          <h2 className="display-md text-brown mb-4">
            Who It May Suit
          </h2>
          <p className="text-brown leading-relaxed">
            {service.whoItSuits}
          </p>
        </div>
      </Section>

      <Section
        background="taupe"
        ariaLabel="What to expect"
      >
        <div className="max-w-3xl mx-auto">
          <h2 className="display-md text-brown mb-4">
            What to Expect at a Visit
          </h2>
          <p className="text-brown leading-relaxed">
            {service.whatToExpect}
          </p>
        </div>
      </Section>

      <Section background="olive" ariaLabel="Book a consultation">
        <div className="text-center max-w-lg mx-auto">
          <h2 className="display-md text-taupe mb-3">
            Interested in {service.title}?
          </h2>
          <p className="text-taupe/80 mb-6 leading-relaxed">
            Book a consultation with {clinic.doctor.shortName} to discuss
            whether this treatment may be right for you.
          </p>
          <Button
            href="/appointment"
            variant="primary-on-dark"
            size="lg"
          >
            Book Consultation
          </Button>
        </div>
      </Section>

      {related.length > 0 && (
        <Section
          background="cream"
          ariaLabel="Related services"
        >
          <div className="max-w-3xl mx-auto">
            <h2 className="display-md text-brown mb-6">
              Related Services
            </h2>
            <div className="grid grid-cols-1 gap-4 md:grid-cols-2 min-[1100px]:grid-cols-3">
              {related.map((item) => (
                <TreatmentCard
                  key={item.slug}
                  title={item.title}
                  description={item.shortDescription}
                  image={item.image}
                  href={`/services/${item.slug}`}
                />
              ))}
            </div>
          </div>
        </Section>
      )}
    </div>
  );
}
