export type ServiceCategory = "skin" | "hair" | "laser";

export interface Service {
  slug: string;
  category: ServiceCategory;
  subcategory: string;
  title: string;
  shortDescription: string;
  image?: string;
  imageUrl?: string;
  whatItIs: string;
  whoItSuits: string;
  whatToExpect: string;
  placeholder: boolean;
}

export interface ServiceCategoryInfo {
  id: ServiceCategory;
  label: string;
  description: string;
}

export type ServiceSummary = Pick<
  Service,
  "slug" | "category" | "title" | "shortDescription" | "image"
>;

export const services: Service[];
export const serviceCategories: ServiceCategoryInfo[];

export function getServicesByCategory(category: ServiceCategory): Service[];
export function getServiceBySlug(slug: string): Service | undefined;
