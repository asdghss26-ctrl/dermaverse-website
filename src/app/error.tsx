"use client";

export default function PageError({ reset }: { reset: () => void }) {
  return (
    <section role="alert" className="site-container py-12">
      <h1 className="display-md">This page could not be loaded.</h1>
      <p>Please check your connection. If a save was interrupted, check its status before trying again.</p>
      <button className="mt-5 rounded-full bg-forest px-6 py-3 text-cream" onClick={reset}>
        Try again
      </button>
    </section>
  );
}
