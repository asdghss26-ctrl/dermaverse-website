import type { Service } from "@/data/services";

export interface ServiceGroup {
  id: string;
  label: string;
  services: Service[];
}

export function getServiceGroups(services: Service[]): ServiceGroup[] {
  const groups = new Map<string, Service[]>();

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
