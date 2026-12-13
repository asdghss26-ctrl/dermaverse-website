import Image from "next/image";
import { ArrowUpRight, Play } from "lucide-react";
import { clinic } from "@/data/clinic";
import { instagramReels } from "@/data/reels";
import { Section } from "@/components/ui/Section";
import { Button } from "@/components/ui/Button";

export function InstagramReelsSection() {
  return (
    <Section
      id="reels"
      background="olive"
      ariaLabel="Dr. Jansi on Instagram Reels"
    >
      <div className="mb-8 flex flex-col justify-between gap-6 md:mb-10 md:flex-row md:items-end">
        <div>
          <p className="eyebrow mb-4 text-taupe/80">On Instagram</p>
          <h2 className="display-lg text-taupe max-w-[14ch]">
            Dr. Jansi
            <br />
            <em className="font-normal italic">on Reels</em>
          </h2>
          <p className="mt-4 max-w-md text-sm leading-relaxed text-taupe/85 md:text-base">
            Short, evidence-based skin, hair, and treatment insights straight from the clinic.
          </p>
        </div>

        <div className="md:pb-1">
          <Button
            href={clinic.instagram.url}
            variant="secondary-on-dark"
            size="md"
            external
            className="min-h-11 gap-2"
          >
            <svg
              className="h-4 w-4 shrink-0"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.75"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
              <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
              <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
            </svg>
            Follow on Instagram
          </Button>
        </div>
      </div>

      <div
        className="hide-scrollbar flex snap-x snap-mandatory gap-4 overflow-x-auto pb-2 md:grid md:grid-cols-4 md:gap-6 md:overflow-visible md:pb-0"
        role="region"
        aria-label="Instagram Reels gallery"
      >
        {instagramReels.map((reel) => (
          <article
            key={reel.id}
            className="group w-[72vw] max-w-[280px] shrink-0 snap-start md:w-auto md:max-w-none"
          >
            <a
              href={reel.reelUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Watch Instagram Reel: ${reel.title}`}
              className="relative block aspect-[9/16] w-full overflow-hidden border border-sand/60 bg-deep-green transition-colors duration-300 hover:border-taupe"
            >
              <Image
                src={reel.coverImage}
                alt={reel.alt}
                fill
                sizes="(min-width: 768px) 25vw, 72vw"
                className="object-cover transition-transform duration-700 ease-out group-hover:scale-105 motion-reduce:transform-none motion-reduce:transition-none"
              />

              {/* Forest scrim for 4.5:1+ text contrast */}
              <div
                className="absolute inset-0 bg-gradient-to-t from-forest/95 via-forest/35 to-forest/20"
                aria-hidden="true"
              />

              {/* Top duration badge */}
              <div className="absolute left-3.5 right-3.5 top-3.5 flex items-center justify-between gap-2">
                <span className="eyebrow rounded-full border border-taupe/40 bg-forest/80 px-2.5 py-1 text-[10px] text-taupe backdrop-blur-xs">
                  {reel.topic}
                </span>
                <span className="text-xs font-medium text-taupe/90 bg-forest/80 px-2 py-0.5 rounded-full">
                  {reel.duration}
                </span>
              </div>

              {/* Center play button */}
              <div
                className="absolute left-1/2 top-1/2 flex h-12 w-12 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full border border-taupe/70 bg-forest/85 text-cream transition-transform duration-300 group-hover:scale-110 motion-reduce:transform-none motion-reduce:transition-none"
                aria-hidden="true"
              >
                <Play className="ml-0.5 h-5 w-5 fill-current" />
              </div>

              {/* Bottom title & CTA */}
              <div className="absolute inset-x-0 bottom-0 p-4">
                <h3 className="font-heading text-lg uppercase leading-snug tracking-wide text-cream">
                  {reel.title}
                </h3>
                <span className="mt-2 inline-flex items-center gap-1 text-xs font-medium uppercase tracking-[0.12em] text-taupe underline underline-offset-4 transition-colors group-hover:text-cream">
                  Watch Reel
                  <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
            </a>
          </article>
        ))}
      </div>
    </Section>
  );
}
