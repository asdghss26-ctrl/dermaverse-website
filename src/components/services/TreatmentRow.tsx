import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { ServiceSummary } from "@/data/services";
import styles from "./services.module.css";

interface TreatmentRowProps {
  service: ServiceSummary;
  index?: number;
}

export function TreatmentRow({ service, index = 0 }: TreatmentRowProps) {
  const monogram = service.title.trim().charAt(0).toUpperCase() || "D";

  return (
    <Link
      href={`/services/${service.slug}`}
      className={styles.row}
      style={{ animationDelay: `${Math.min(index, 11) * 18}ms` }}
    >
      <span className={styles.thumb}>
        <span className={styles.thumbLetter} aria-hidden="true">
          {monogram}
        </span>
      </span>

      <span className={styles.rowText}>
        <span className={styles.title}>{service.title}</span>
        <span className={styles.description}>{service.shortDescription}</span>
      </span>

      <ChevronRight
        className={styles.chevron}
        strokeWidth={1.5}
        aria-hidden="true"
      />
    </Link>
  );
}
