import Image from "next/image";
import Link from "next/link";
import type { CategoryInfo } from "@/lib/serviceCategories";
import styles from "./services.module.css";

interface CategoryCardProps {
  category: CategoryInfo;
  count: number;
  priority?: boolean;
}

export function CategoryCard({ category, count, priority = false }: CategoryCardProps) {
  return (
    <Link
      href={`/services/${category.slug}`}
      className={`${styles.categoryCard} fade-in`}
    >
      <span className={styles.cardMedia}>
        <Image
          src={category.image}
          alt=""
          fill
          priority={priority}
          sizes="(min-width: 768px) 384px, 100vw"
          className={styles.cardImage}
        />
        <span className={styles.cardOverlay} aria-hidden="true" />
      </span>

      <span className={styles.cardContent}>
        <span className={styles.cardTitle}>{category.label}</span>
        <span className={styles.cardDescription}>
          {category.shortDescription}
        </span>
        <span className={styles.cardCount}>
          {count} {count === 1 ? "treatment" : "treatments"}
        </span>
        <span className={styles.cardCta}>Explore Treatments →</span>
      </span>
    </Link>
  );
}
