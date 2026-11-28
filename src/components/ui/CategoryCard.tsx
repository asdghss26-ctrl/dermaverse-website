import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { cn } from "@/lib/utils";

interface CategoryCardProps {
  label: string;
  href: string;
  description: string;
  image: string;
  alt: string;
  index?: number;
  className?: string;
}

export function CategoryCard({
  label,
  href,
  description,
  image,
  alt,
  index = 0,
  className,
}: CategoryCardProps) {
  return (
    <article
      className={cn("group min-w-0 fade-in", className)}
      style={{ animationDelay: `${index * 0.08}s` }}
    >
      <Link
        href={href}
        className="block overflow-hidden rounded-md border border-sand bg-cream shadow-xs transition-all duration-300 hover:border-sand-strong hover:shadow-md"
      >
        <div className="relative h-40 w-full overflow-hidden md:aspect-[16/10] md:h-auto md:max-h-[220px]">
          <Image
            src={image}
            alt={alt}
            fill
            sizes="(min-width: 768px) 33vw, 100vw"
            className="object-cover transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transform-none motion-reduce:transition-none"
          />
        </div>
        <div className="flex flex-col gap-1.5 p-4 md:p-5">
          <p className="eyebrow text-sand-strong">Category</p>
          <h2 className="font-heading text-2xl uppercase leading-tight tracking-wide text-brown transition-colors duration-300 group-hover:text-sand-strong">
            {label}
          </h2>
          <p className="line-clamp-2 text-sm leading-relaxed text-brown">{description}</p>
          <span className="mt-1 inline-flex min-h-[44px] items-center gap-2 text-sm font-medium text-sand-strong underline underline-offset-4 transition-colors group-hover:text-brown">
            Explore Treatments
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </span>
        </div>
      </Link>
    </article>
  );
}
