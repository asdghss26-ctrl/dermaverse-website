import { clinic, directionsUrl } from "@/data/clinic";
import { Section } from "@/components/ui/Section";
import { MapPinIcon, NavigationIcon } from "@/components/icons/LocationIcons";
import styles from "./VisitSection.module.css";

export function VisitSection() {
  return (
    <Section id="visit" background="cream" ariaLabel="Visit our clinic">
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12 lg:gap-16">
        <div className="lg:col-span-5">
          <p className="eyebrow mb-4 text-sand-strong">Visit</p>
          <h2 className="display-lg text-brown max-w-[14ch]">
            Find us in
            <br />
            <em className="font-normal italic">Adyar.</em>
          </h2>

          <p className="mt-5 text-base text-brown">{clinic.hours}</p>
        </div>

        <div className="lg:col-span-7">
          <div className={styles.card}>
            <div className={styles.addressRow}>
              <div className={styles.iconBadge}>
                <MapPinIcon size={22} className={styles.pinIcon} />
              </div>

              <div className={styles.content}>
                <p className={`eyebrow text-sand-strong ${styles.label}`}>
                  Clinic address
                </p>
                <p className="mt-2 text-lg leading-relaxed text-brown">
                  {clinic.address.full}
                </p>
                <p className="mt-3 text-sm text-brown">
                  {clinic.address.parking}
                </p>

                <a
                  href={directionsUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.directions}
                >
                  <NavigationIcon size={18} className={styles.directionsIcon} />
                  Get directions
                </a>
              </div>
            </div>
          </div>
        </div>
      </div>
    </Section>
  );
}
