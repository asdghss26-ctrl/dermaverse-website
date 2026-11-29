import Link from "next/link";
import { ChevronRight } from "lucide-react";
import type { ServiceSummary } from "@/data/services";
import styles from "./services.module.css";

interface TreatmentRowProps {
  service: ServiceSummary;
  index?: number;
  label?: string;
}

export function TreatmentRow({ service, index = 0, label }: TreatmentRowProps) {
  return (
    <Link
      href={`/services/${service.slug}`}
      className={`${styles.row} fade-in`}
      style={{ animationDelay: `${Math.min(index, 11) * 18}ms` }}
    >
      <span className={styles.rowBody}>
        {label && <span className={styles.resultLabel}>{label}</span>}
        <span className={styles.title}>{service.title}</span>
        <span className={styles.descriptionWrap}>
          <span className={styles.description}>{service.shortDescription}</span>
        </span>
      </span>

      <ChevronRight
        className={styles.chevron}
        strokeWidth={1.5}
        aria-hidden="true"
      />
    </Link>
  );
}
