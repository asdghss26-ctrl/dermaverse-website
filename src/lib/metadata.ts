import type { Metadata } from "next";
import { clinic, SITE_URL } from "@/data/clinic";

export function pageMetadata(path: string, label: string, description: string): Metadata {
  const title = `${label} | ${clinic.name}`;
  const images = [{ url: "/images/og-image.jpg", width: 1200, height: 630, alt: clinic.fullName }];
  return {
    title: { absolute: title },
    description,
    alternates: { canonical: path },
    openGraph: {
      title,
      description,
      url: SITE_URL + path,
      siteName: clinic.fullName,
      locale: "en_IN",
      type: "website",
      images,
    },
    twitter: { card: "summary_large_image", title, description, images },
  };
}
