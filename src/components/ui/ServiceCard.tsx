import { TreatmentCard } from "@/components/ui/TreatmentCard";

interface ServiceCardProps {
  title: string;
  description: string;
  href: string;
  image?: string;
  index?: number;
  className?: string;
}

export function ServiceCard({
  title,
  description,
  href,
  image,
  className,
}: ServiceCardProps) {
  return (
    <TreatmentCard
      title={title}
      description={description}
      href={href}
      image={image}
      className={className}
    />
  );
}
