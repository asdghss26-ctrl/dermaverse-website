import type { MetadataRoute } from "next";
import { SITE_URL } from "@/data/clinic";
import { services } from "@/data/services";

export default function sitemap(): MetadataRoute.Sitemap {
  const staticPages = [
    { url: `${SITE_URL}/`, priority: 1.0 },
    { url: `${SITE_URL}/services`, priority: 0.9 },
    { url: `${SITE_URL}/services/skin`, priority: 0.8 },
    { url: `${SITE_URL}/services/hair`, priority: 0.8 },
    { url: `${SITE_URL}/services/laser`, priority: 0.8 },
    { url: `${SITE_URL}/about`, priority: 0.8 },
    { url: `${SITE_URL}/gallery`, priority: 0.6 },
    { url: `${SITE_URL}/faq`, priority: 0.6 },
    { url: `${SITE_URL}/contact`, priority: 0.8 },
    { url: `${SITE_URL}/appointment`, priority: 0.9 },
  ];

  const servicePages = services.map((s) => ({
    url: `${SITE_URL}/services/${s.slug}`,
    priority: 0.7,
  }));

  return [...staticPages, ...servicePages];
}
