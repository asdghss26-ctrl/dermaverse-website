"use client";

import type { ServiceGroup } from "@/lib/serviceGroups";
import styles from "./services.module.css";

interface SubcategoryChipsProps {
  groups: ServiceGroup[];
  selectedId: string;
  onSelect: (id: string) => void;
}

export function SubcategoryChips({
  groups,
  selectedId,
  onSelect,
}: SubcategoryChipsProps) {
  return (
    <div
      className={styles.chipRow}
      role="group"
      aria-label="Treatment subcategories"
    >
      {groups.map((group) => {
        const active = group.id === selectedId;

        return (
          <button
            key={group.id}
            type="button"
            className={`${styles.chip} ${active ? styles.chipActive : ""} fade-in`}
            aria-pressed={active}
            onClick={() => onSelect(group.id)}
          >
            <span>{group.label}</span>
            <span className={styles.chipCount}>{group.services.length}</span>
          </button>
        );
      })}
    </div>
  );
}
