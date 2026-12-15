import type { Service } from "@/data/services";

export type TreatmentSummary = Pick<Service, "slug" | "title" | "subcategory" | "shortDescription" | "category" | "image">;

export interface ServiceGroup {
  id: string;
  label: string;
  services: TreatmentSummary[];
}

export function getServiceGroups(services: TreatmentSummary[]): ServiceGroup[] {
  const groups = new Map<string, TreatmentSummary[]>();

  for (const service of services) {
    const label = service.subcategory || "Treatments";
    const group = groups.get(label) ?? [];
    group.push(service);
    groups.set(label, group);
  }

  return Array.from(groups, ([label, grouped]) => ({
    id: label.toLowerCase().replace(/[^a-z0-9]+/g, "-"),
    label,
    services: grouped,
  }));
}
