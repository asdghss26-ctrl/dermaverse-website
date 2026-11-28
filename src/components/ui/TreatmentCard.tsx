import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";
import styles from "./treatment-card.module.css";

interface TreatmentCardProps {
  title: string;
  description: string;
  href: string;
  image?: string;
  className?: string;
}

export function TreatmentCard({
  title,
  description,
  href,
  image,
  className,
}: TreatmentCardProps) {
  const monogram = title.trim().charAt(0).toUpperCase() || "D";

  return (
    <article className={cn(styles.card, className)}>
      <Link href={href} className={styles.link}>
        <div className={styles.media}>
          {image ? (
            <Image
              src={image}
              alt={title}
              fill
              sizes="(min-width: 1100px) 33vw, (min-width: 640px) 50vw, 100vw"
              className={styles.image}
            />
          ) : (
            <span className={styles.monogram} aria-hidden="true">
              {monogram}
            </span>
          )}
        </div>

        <div className={styles.body}>
          <h3 className={styles.title}>{title}</h3>
          <p className={styles.description}>{description}</p>
          <span className={styles.more}>
            Learn more
            <ArrowRight className={styles.moreIcon} aria-hidden="true" />
          </span>
        </div>
      </Link>
    </article>
  );
}
