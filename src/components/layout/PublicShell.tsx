"use client";

import { useEffect, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { Header } from "./Header";
import { MobileBottomBar } from "./MobileBottomBar";
import { MotionConfig } from "framer-motion";

/**
 * Wraps the public website chrome (header, footer, mobile bar) and
 * enables Lenis smooth scrolling on public routes only.
 * Renders nothing when the current route starts with /admin,
 * so the admin dashboard gets a clean, isolated viewport.
 */
export function PublicShell({ children, footer }: { children: ReactNode; footer: ReactNode }) {
  const pathname = usePathname();
  const isAdmin = pathname.startsWith("/admin");

  useEffect(() => {
    if (isAdmin) return;
    const media = matchMedia("(pointer: fine) and (prefers-reduced-motion: no-preference)");
    let instance: import("lenis").default | undefined;
    let generation = 0;
    const sync = async () => {
      const current = ++generation;
      instance?.destroy();
      instance = undefined;
      if (!media.matches || document.hidden) return;
      const lenis = await import("lenis").catch(() => null);
      if (lenis && current === generation) {
        instance = new lenis.default({ duration: 1.15, smoothWheel: true, autoRaf: true });
      }
    };
    void sync();
    media.addEventListener("change", sync);
    document.addEventListener("visibilitychange", sync);
    return () => {
      generation++;
      instance?.destroy();
      media.removeEventListener("change", sync);
      document.removeEventListener("visibilitychange", sync);
    };
  }, [isAdmin]);

  if (isAdmin) {
    return <>{children}</>;
  }

  return (
    <MotionConfig reducedMotion="user">
      <a href="#main-content" className="skip-link">
        Skip to main content
      </a>
      <Header />
      <main
        id="main-content"
        className="flex-1 overflow-x-clip min-w-0"
      >
        {children}
      </main>
      {footer}
      <MobileBottomBar />
    </MotionConfig>
  );
}
