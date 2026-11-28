"use client";

import { useMemo, useState } from "react";
import type { Service, ServiceCategory } from "@/data/services";
import { getServiceGroups } from "@/lib/serviceGroups";
import { TreatmentCard } from "@/components/ui/TreatmentCard";
import { ScrollReveal } from "@/components/ui/ScrollReveal";
import { cn } from "@/lib/utils";

interface TreatmentListProps {
  category: ServiceCategory;
  services: Service[];
}

export function TreatmentList({ category, services }: TreatmentListProps) {
  const [activeGroup, setActiveGroup] = useState("all");
  const groups = useMemo(() => getServiceGroups(services), [services]);
  const visible =
    activeGroup === "all"
      ? services
      : groups.find((group) => group.id === activeGroup)?.services ?? services;

  const chipClass = (active: boolean) =>
    cn(
      "min-h-[44px] shrink-0 rounded-pill border px-4 text-sm font-medium transition-colors",
      active
        ? "border-forest bg-forest text-cream"
        : "border-sand bg-cream text-sand-strong hover:border-sand-strong"
    );

  return (
    <>
      <div
        className="no-scrollbar mb-5 overflow-x-auto pb-1"
        role="group"
        aria-label={`${category} treatment groups`}
      >
        <div className="flex w-max gap-2">
          <button
            type="button"
            onClick={() => setActiveGroup("all")}
            aria-pressed={activeGroup === "all"}
            className={chipClass(activeGroup === "all")}
          >
            All treatments
          </button>
          {groups.map((group) => (
            <button
              key={group.id}
              type="button"
              onClick={() => setActiveGroup(group.id)}
              aria-pressed={activeGroup === group.id}
              className={chipClass(activeGroup === group.id)}
            >
              {group.label}
            </button>
          ))}
        </div>
      </div>

      {visible.length > 0 ? (
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-5 min-[1100px]:grid-cols-3">
          {visible.map((service, index) => (
            <ScrollReveal key={service.slug} delay={(index % 3) * 0.045}>
              <TreatmentCard
                title={service.title}
                description={service.shortDescription}
                href={`/services/${service.slug}`}
                image={service.image}
              />
            </ScrollReveal>
          ))}
        </div>
      ) : (
        <p className="text-brown">No treatments in this group.</p>
      )}
    </>
  );
}
