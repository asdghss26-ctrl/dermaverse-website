import { clinic, SITE_URL } from "@/data/clinic";

import Link from "next/link";

function Schema({ data }: { data: object }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data).replace(/</g, "\\u003c") }}
    />
  );
}

export function Breadcrumbs({
  category,
  service,
}: {
  category?: { label: string; slug: string };
  service?: { title: string; slug: string; shortDescription: string };
}) {
  const pages = [
    { label: "Home", path: "/" },
    { label: "Services", path: "/services" },
  ];
  if (category) pages.push({ label: category.label, path: "/services/" + category.slug });
  if (service) pages.push({ label: service.title, path: "/services/" + service.slug });
  return (
    <>
      <nav aria-label="Breadcrumb" className="mb-5 text-sm text-forest">
        <ol className="flex flex-wrap gap-2">
          {pages.map(({ label, path }, i) => (
            <li key={path}>
              {i > 0 && <span aria-hidden="true">/ </span>}
              {i === pages.length - 1 ? (
                <span aria-current="page">{label}</span>
              ) : (
                <Link className="underline underline-offset-4" href={path}>
                  {label}
                </Link>
              )}
            </li>
          ))}
        </ol>
      </nav>
      <Schema
        data={{
          "@context": "https://schema.org",
          "@type": "BreadcrumbList",
          itemListElement: pages.map(({ label, path }, i) => ({
            "@type": "ListItem",
            position: i + 1,
            name: label,
            item: SITE_URL + path,
          })),
        }}
      />
      {service && (
        <Schema
          data={{
            "@context": "https://schema.org",
            "@type": "Service",
            url: SITE_URL + "/services/" + service.slug,
            name: service.title,
            description: service.shortDescription,
            provider: { "@type": "MedicalClinic", "@id": SITE_URL + "/#clinic", name: clinic.fullName },
          }}
        />
      )}
    </>
  );
}

export function PhysicianJsonLd() {
  const data = {
    "@context": "https://schema.org",
    "@type": ["Physician", "Person"],
    "@id": `${SITE_URL}/#physician`,
    name: clinic.doctor.name,
    description: clinic.doctor.approach,
    medicalSpecialty: "https://schema.org/Dermatology",
    worksFor: {
      "@type": "MedicalClinic",
      "@id": SITE_URL + "/#clinic",
      name: clinic.fullName,
    },
    address: {
      "@type": "PostalAddress",
      streetAddress: `${clinic.address.line1}, ${clinic.address.line2}`,
      addressLocality: clinic.address.city,
      addressRegion: clinic.address.state,
      postalCode: clinic.address.pincode,
      addressCountry: "IN",
    },
    telephone: clinic.phone.href.replace("tel:", ""),
    url: SITE_URL,
    ...(clinic.doctor.portraitUrl ? { image: `${SITE_URL}${encodeURI(clinic.doctor.portraitUrl)}` } : {}),
  };

  return <Schema data={data} />;
}

export function WebsiteJsonLd() {
  return (
    <Schema
      data={{
        "@context": "https://schema.org",
        "@type": "WebSite",
        "@id": SITE_URL + "/#website",
        url: SITE_URL,
        name: clinic.name,
        publisher: { "@id": SITE_URL + "/#clinic" },
      }}
    />
  );
}

export function LocalBusinessJsonLd() {
  const data = {
    "@context": "https://schema.org",
    "@type": "MedicalClinic",
    "@id": `${SITE_URL}/#clinic`,
    name: clinic.fullName,
    description: `Adyar dermatologist clinic in Chennai led by ${clinic.doctor.name}. ${clinic.doctor.approach}`,
    medicalSpecialty: "https://schema.org/Dermatology",
    areaServed: {
      "@type": "Place",
      name: "Adyar, Chennai",
    },
    openingHoursSpecification: [
      {
        "@type": "OpeningHoursSpecification",
        dayOfWeek: ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"],
        opens: "10:00",
        closes: "20:00",
      },
    ],
    telephone: clinic.phone.href.replace("tel:", ""),
    url: SITE_URL,
    address: {
      "@type": "PostalAddress",
      streetAddress: `${clinic.address.line1}, ${clinic.address.line2}`,
      addressLocality: clinic.address.city,
      addressRegion: clinic.address.state,
      postalCode: clinic.address.pincode,
      addressCountry: "IN",
    },
  };

  return <Schema data={data} />;
}
