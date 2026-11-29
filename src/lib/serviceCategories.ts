import {
  serviceCategories,
  services,
  type Service,
} from "@/data/services";
import { clinic } from "@/data/clinic";

export const CATEGORY_SLUGS = ["skin", "hair", "laser"] as const;

export type CategorySlug = (typeof CATEGORY_SLUGS)[number];

export function toCategorySlug(value: string): string {
  return (value ?? "").trim().toLowerCase();
}

export function isCategorySlug(value: string): value is CategorySlug {
  return (CATEGORY_SLUGS as readonly string[]).includes(value);
}

export function normalizeCategory(value: unknown): CategorySlug | null {
  if (typeof value !== "string") return null;

  const slug = toCategorySlug(value);
  return isCategorySlug(slug) ? slug : null;
}

export interface CategoryInfo {
  slug: CategorySlug;
  label: string;
  shortDescription: string;
  description: string;
  image: string;
  metaTitle: string;
  metaDescription: string;
}

interface CategoryCopy {
  description: string;
  image: string;
  metaTitle: string;
  metaDescription: string;
}

const CATEGORY_COPY: Record<CategorySlug, CategoryCopy> = {
  skin: {
    description:
      "Comprehensive dermatological care for acne, pigmentation, ageing, paediatric concerns and minor surgical needs — delivered with clinical precision and natural results.",
    image: "/images/hero/skin.webp",
    metaTitle: "Skin Treatments",
    metaDescription: `Explore skin treatments at ${clinic.fullName} in Adyar, Chennai.`,
  },
  hair: {
    description:
      "Evaluation and treatment of hair loss, thinning and scalp conditions — with personalised, evidence-based care.",
    image: "/images/hero/microneedling-hairline.webp",
    metaTitle: "Hair & Scalp Treatments",
    metaDescription: `Explore hair and scalp treatments at ${clinic.fullName} in Adyar, Chennai.`,
  },
  laser: {
    description:
      "Energy-based laser therapies for pigmentation, hair reduction, scar management and skin rejuvenation — performed with precision and care.",
    image: "/images/hero/carbon-laser-facial.webp",
    metaTitle: "Laser Treatments",
    metaDescription: `Explore laser treatments at ${clinic.fullName} in Adyar, Chennai.`,
  },
};

function getDataCategory(slug: CategorySlug) {
  return serviceCategories.find(
    (category) => normalizeCategory(category.id) === slug
  );
}

const CATEGORY_INFO: Record<CategorySlug, CategoryInfo> = {
  skin: {
    slug: "skin",
    label: getDataCategory("skin")?.label ?? "Skin",
    shortDescription: getDataCategory("skin")?.description ?? "",
    ...CATEGORY_COPY.skin,
  },
  hair: {
    slug: "hair",
    label: getDataCategory("hair")?.label ?? "Hair",
    shortDescription: getDataCategory("hair")?.description ?? "",
    ...CATEGORY_COPY.hair,
  },
  laser: {
    slug: "laser",
    label: getDataCategory("laser")?.label ?? "Laser",
    shortDescription: getDataCategory("laser")?.description ?? "",
    ...CATEGORY_COPY.laser,
  },
};

export interface NormalizedService extends Service {
  categorySlug: CategorySlug;
}

export function normalizeServices(
  list: readonly Service[] = services
): NormalizedService[] {
  const normalized: NormalizedService[] = [];

  for (const service of list) {
    const slug = normalizeCategory(service.category);

    if (!slug) {
      console.warn(
        `[services] "${service.title}" (${service.slug}) has no valid category. Expected skin, hair or laser; received ${JSON.stringify(
          service.category
        )}. Treatment skipped.`
      );
      continue;
    }

    normalized.push({ ...service, categorySlug: slug });
  }

  return normalized;
}

export function getTreatmentsByCategory(
  category: CategorySlug,
  list: readonly Service[] = services
): NormalizedService[] {
  return normalizeServices(list).filter(
    (service) => service.categorySlug === category
  );
}

export function getCategoryCounts(
  list: readonly Service[] = services
): Record<CategorySlug, number> {
  const counts: Record<CategorySlug, number> = {
    skin: 0,
    hair: 0,
    laser: 0,
  };

  for (const service of normalizeServices(list)) {
    counts[service.categorySlug] += 1;
  }

  return counts;
}

export function getCategoryConfig(
  slug: string | null | undefined
): CategoryInfo | undefined {
  if (!slug) return undefined;

  const normalized = normalizeCategory(slug);
  return normalized ? CATEGORY_INFO[normalized] : undefined;
}

export function getCategoryList(): (CategoryInfo & { count: number })[] {
  const counts = getCategoryCounts();

  return CATEGORY_SLUGS.map((slug) => ({
    ...CATEGORY_INFO[slug],
    count: counts[slug],
  }));
}
