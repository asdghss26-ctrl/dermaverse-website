"use client";

import { useSyncExternalStore, useMemo, useState } from "react";
import { Search, X } from "lucide-react";
import type { TreatmentSummary } from "@/lib/serviceGroups";
import { getServiceGroups } from "@/lib/serviceGroups";
import { SubcategoryChips } from "./SubcategoryChips";
import { TreatmentRow } from "./TreatmentRow";
import styles from "./services.module.css";

function subscribe(refresh: () => void) {
  window.addEventListener("popstate", refresh);
  window.addEventListener("treatment-filter", refresh);
  return () => {
    window.removeEventListener("popstate", refresh);
    window.removeEventListener("treatment-filter", refresh);
  };
}

const COLLAPSED_LIMIT = 12;

interface CategoryTreatmentsProps {
  treatments: TreatmentSummary[];
}

export function CategoryTreatments({ treatments }: CategoryTreatmentsProps) {
  const requestedGroup = useSyncExternalStore(subscribe,
    () => new URLSearchParams(location.search).get("group"), () => null);
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState<Set<string>>(() => new Set());

  const groups = useMemo(() => [
    { id: "all", label: "All treatments", services: treatments },
    ...getServiceGroups(treatments),
  ], [treatments]);
  const selectedGroup = groups.find(group => group.id === requestedGroup) ?? groups[0];
  const needle = query.trim().toLowerCase();

  const filtered = useMemo(
    () =>
      treatments.filter((service) =>
        service.title.toLowerCase().includes(needle)
      ),
    [needle, treatments]
  );

  const isSearching = needle.length > 0;
  const allVisible = isSearching ? filtered : selectedGroup?.services ?? [];
  const isExpanded = selectedGroup.id === "all" || expanded.has(selectedGroup.id);
  const visible =
    !isSearching && !isExpanded
      ? allVisible.slice(0, COLLAPSED_LIMIT)
      : allVisible;

  const canShowAll =
    !isSearching &&
    Boolean(selectedGroup) &&
    !isExpanded &&
    selectedGroup.services.length > COLLAPSED_LIMIT;

  const selectGroup = (id: string) => {
    const url = new URL(location.href);
    if (id === "all") url.searchParams.delete("group");
    else url.searchParams.set("group", id);
    history.replaceState(null, "", url);
    window.dispatchEvent(new Event("treatment-filter"));
  };

  const showAll = () => {
    if (!selectedGroup) return;
    setExpanded((current) => new Set(current).add(selectedGroup.id));
  };

  return (
    <div className={styles.treatments}>
      <div
        className={`${styles.controls} ${isSearching ? styles.controlsSearching : ""}`}
      >
        <div className={styles.searchWrap}>
          <Search className={styles.searchIcon} aria-hidden="true" />
          <label className={styles.srOnly} htmlFor="category-treatment-search">
            Search treatments by title
          </label>
          <input
            id="category-treatment-search"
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

        {!isSearching && (
          <SubcategoryChips
            groups={groups}
            selectedId={selectedGroup?.id ?? ""}
            onSelect={selectGroup}
          />
        )}
      </div>

      <p className={styles.srOnly} aria-live="polite">
        {visible.length} treatments shown
      </p>

      {allVisible.length === 0 ? (
        <p className={styles.empty}>No treatments found</p>
      ) : (
        <>
          <div className={styles.grid}>
            {visible.map((service, index) => (
              <TreatmentRow
                key={service.slug}
                service={service}
                index={index}
                label={isSearching ? service.subcategory : undefined}
              />
            ))}
          </div>

          {canShowAll && selectedGroup && (
            <div className={styles.showAllWrap}>
              <button
                type="button"
                className={styles.showAll}
                onClick={showAll}
              >
                Show all ({selectedGroup.services.length})
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}
