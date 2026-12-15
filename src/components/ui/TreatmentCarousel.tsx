"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import type { ReactNode } from "react";
import styles from "./treatment-card.module.css";

interface TreatmentCarouselProps {
  count: number;
  children: ReactNode;
}

export function TreatmentCarousel({ count, children }: TreatmentCarouselProps) {
  const trackRef = useRef<HTMLDivElement>(null);
  const [active, setActive] = useState(0);

  const scrollToIndex = useCallback((index: number) => {
    const track = trackRef.current;
    const slide = track?.children[index] as HTMLElement | undefined;
    if (!track || !slide) return;

    const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const left =
      slide.getBoundingClientRect().left -
      track.getBoundingClientRect().left +
      track.scrollLeft -
      20;

    track.scrollTo({
      left: Math.max(0, left),
      behavior: reduceMotion ? "auto" : "smooth",
    });
    setActive(index);
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    const updateActive = () => {
      const slides = Array.from(track.children) as HTMLElement[];
      if (!slides.length) return;

      const trackLeft = track.getBoundingClientRect().left + 20;
      let nearest = 0;
      let nearestDistance = Number.POSITIVE_INFINITY;

      slides.forEach((slide, index) => {
        const distance = Math.abs(slide.getBoundingClientRect().left - trackLeft);
        if (distance < nearestDistance) {
          nearestDistance = distance;
          nearest = index;
        }
      });

      setActive(nearest);
    };

    updateActive();
    let frame = 0;
    const scheduleUpdate = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        updateActive();
      });
    };
    track.addEventListener("scroll", scheduleUpdate, { passive: true });
    window.addEventListener("resize", updateActive);

    return () => {
      cancelAnimationFrame(frame);
      track.removeEventListener("scroll", scheduleUpdate);
      window.removeEventListener("resize", updateActive);
    };
  }, [count]);

  return (
    <div className={styles.carouselWrap}>
      <div
        ref={trackRef}
        className={styles.carousel}
        role="region"
        aria-roledescription="carousel"
        aria-label="Treatments"
      >
        {children}
      </div>

      <div className={styles.dots} role="group" aria-label="Choose a treatment">
        {Array.from({ length: count }).map((_, index) => (
          <button
            key={index}
            type="button"
            className={`${styles.dot} ${index === active ? styles.dotActive : ""}`}
            aria-label={`Go to treatment ${index + 1} of ${count}`}
            aria-current={index === active ? "true" : undefined}
            onClick={() => scrollToIndex(index)}
          />
        ))}
      </div>
    </div>
  );
}
