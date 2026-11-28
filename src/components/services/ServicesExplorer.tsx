"use client";

import { useMemo, useState } from "react";
import Image from "next/image";
import { Search, X } from "lucide-react";
import type {
  ServiceCategory,
  ServiceCategoryInfo,
  ServiceSummary,
} from "@/data/services";
import { TreatmentRow } from "./TreatmentRow";
import styles from "./services.module.css";

export interface CategoryBanner extends ServiceCategoryInfo {
  image: string;
}

type TabId = "all" | ServiceCategory;

interface ServicesExplorerProps {
  services: ServiceSummary[];
  categories: CategoryBanner[];
}

export function ServicesExplorer({
  services,
  categories,
}: ServicesExplorerProps) {
  const [activeTab, setActiveTab] = useState<TabId>("all");
  const [query, setQuery] = useState("");

  const needle = query.trim().toLowerCase();

  const tabs: { id: TabId; label: string }[] = [
    { id: "all", label: "All" },
    ...categories.map((category) => ({
      id: category.id,
      label: category.label,
    })),
  ];

  const visibleCategories = useMemo(
    () =>
      categories.filter(
        (category) =>
          (activeTab === "all" || activeTab === category.id) &&
          services.some(
            (service) =>
              service.category === category.id &&
              service.title.toLowerCase().includes(needle)
          )
      ),
    [activeTab, categories, needle, services]
  );

  const resultCount = useMemo(
    () =>
      services.filter(
        (service) =>
          (activeTab === "all" || activeTab === service.category) &&
          service.title.toLowerCase().includes(needle)
      ).length,
    [activeTab, needle, services]
  );

  return (
    <div className={styles.explorer}>
      <div className={styles.stickyBar}>
        <div className={`${styles.container} ${styles.barInner}`}>
          <div
            className={styles.tabs}
            role="group"
            aria-label="Filter treatments by category"
          >
            {tabs.map((tab) => (
              <button
                key={tab.id}
                type="button"
                className={`${styles.tab} ${
                  activeTab === tab.id ? styles.tabActive : ""
                }`.trim()}
                aria-pressed={activeTab === tab.id}
                onClick={() => setActiveTab(tab.id)}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className={styles.searchWrap}>
            <Search className={styles.searchIcon} aria-hidden="true" />
            <label className={styles.srOnly} htmlFor="service-search">
              Search treatments by title
            </label>
            <input
              id="service-search"
              className={styles.searchInput}
              type="search"
              placeholder="Search treatments"
              autoComplete="off"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
            {query && (
              <button
                type="button"
                className={styles.clearButton}
                aria-label="Clear search"
                onClick={() => setQuery("")}
              >
                <X className={styles.clearIcon} aria-hidden="true" />
              </button>
            )}
          </div>
        </div>
      </div>

      <p className={styles.srOnly} aria-live="polite">
        {resultCount} treatments shown
      </p>

      <div className={styles.page} id="services-results">
        <div className={`${styles.container} ${styles.content}`}>
          {visibleCategories.length === 0 ? (
            <p className={styles.empty}>
              No treatments match your search. Try a different title.
            </p>
          ) : (
            visibleCategories.map((category, categoryIndex) => {
              const matching = services.filter(
                (service) =>
                  service.category === category.id &&
                  service.title.toLowerCase().includes(needle)
              );

              const headingId = `services-${category.id}-heading`;

              return (
                <section
                  key={category.id}
                  className={styles.categoryBlock}
                  aria-labelledby={headingId}
                >
                  <div className={styles.banner}>
                    <Image
                      src={category.image}
                      alt=""
                      fill
                      priority={categoryIndex === 0}
                      sizes="(min-width: 1100px) 1168px, (min-width: 768px) 736px, 361px"
                      className={styles.bannerImage}
                    />
                    <div className={styles.bannerScrim} aria-hidden="true" />
                    <div className={styles.bannerText}>
                      <h2 id={headingId} className={styles.bannerTitle}>
                        {category.label}
                      </h2>
                      <p className={styles.bannerDescription}>
                        {category.description}
                      </p>
                    </div>
                  </div>

                  <div className={styles.grid}>
                    {matching.map((service, index) => (
                      <TreatmentRow
                        key={service.slug}
                        service={service}
                        index={index}
                      />
                    ))}
                  </div>
                </section>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
