import assert from "node:assert/strict";
import { chromium } from "playwright-core";
import { serviceCategories, services } from "../src/data/services.js";

const base = "http://127.0.0.1:3187";
const origin = "https://dermverseclinic.com";
const categories = serviceCategories.map(({ id }) => "/services/" + id);
const treatments = new Map(services.map((s) => ["/services/" + s.slug, s]));
const paths = [
  "/", "/about", "/appointment", "/contact", "/faq", "/gallery", "/services",
  ...categories, ...treatments.keys(),
];

const get = (path) => fetch(base + path, { redirect: "manual" });
const robots = await get("/robots.txt");
assert.equal(robots.status, 200);
assert.ok((await robots.text()).split(/\r?\n/).includes("Sitemap: " + origin + "/sitemap.xml"));
const sitemap = await get("/sitemap.xml");
assert.equal(sitemap.status, 200);
const urls = [...(await sitemap.text()).matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => m[1]);
assert.deepEqual(urls.sort(), paths.map((path) => origin + path).sort(), "Unexpected sitemap URLs");

for (const path of ["/admin", "/api/appointments"]) {
  const response = await get(path);
  assert.equal(response.status, path === "/admin" ? 200 : 405, path);
  assert.match(response.headers.get("x-robots-tag") || "", /\bnoindex\b/i, path);
}
const booking = await get("/book");
assert.ok([307, 308].includes(booking.status));
assert.equal(new URL(booking.headers.get("location"), base).href, base + "/appointment");

const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH });
try {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.route("**/*", (route) => {
    const req = route.request();
    return req.resourceType() === "document" && new URL(req.url()).origin === base
      ? route.continue()
      : route.abort();
  });
  const titles = new Set();
  const descriptions = new Set();
  const inbound = new Set();
  const images = new Set();
  const links = new Map();
  for (const path of paths) {
    const response = await page.goto(base + path);
    assert.equal(response.status(), 200, path);
    assert.equal(page.url(), base + path, "Unexpected redirect at " + path);
    const data = await page.evaluate((origin) => {
      const all = (selector) => [...document.querySelectorAll(selector)];
      const meta = (name) => document.querySelector(`meta[name="${name}"],meta[property="${name}"]`)?.content;
      return {
        title: document.title.trim(),
        description: meta("description")?.trim(),
        canonical: all('link[rel="canonical"]').map((link) => link.href),
        robots: meta("robots"),
        ogUrl: meta("og:url"),
        image: meta("og:image"),
        headings: all("h1").map((h) => h.textContent.trim()),
        schema: all('script[type="application/ld+json"]').map((s) => JSON.parse(s.textContent)),
        links: all("a[href]").filter((a) => [location.origin, origin].includes(a.origin)).map((a) => a.pathname),
      };
    }, origin);
    assert.deepEqual(data.canonical, [origin + path], path);
    assert.equal(new URL(data.ogUrl).href, origin + path, path);
    assert.equal(new URL(data.image).origin, origin, path);
    images.add(new URL(data.image).pathname);
    assert.doesNotMatch([data.robots, response.headers()["x-robots-tag"]].join(" "), /\b(noindex|none)\b/i, path);
    assert.ok(data.headings.length === 1 && data.headings[0], "Expected one heading at " + path);
    assert.ok(data.title && !titles.has(data.title), "Missing or repeated title at " + path);
    assert.ok(data.description && !descriptions.has(data.description), "Missing or repeated description at " + path);
    titles.add(data.title);
    descriptions.add(data.description);
    links.set(path, new Set(data.links));
    for (const target of links.get(path)) {
      assert.ok(paths.includes(target), path + " links to unknown page " + target);
      if (target !== path) inbound.add(target);
    }
    if (treatments.has(path)) {
      const treatment = treatments.get(path);
      const service = data.schema.find((s) => s["@type"] === "Service");
      const crumbs = data.schema.find((s) => s["@type"] === "BreadcrumbList");
      const category = "/services/" + treatment.category;
      assert.ok(links.get(category)?.has(path), category + " missing link to " + path);
      assert.equal(service?.url, origin + path, path);
      assert.equal(service?.provider?.["@id"], origin + "/#clinic", path);
      assert.deepEqual(crumbs?.itemListElement.map((c) => c.item),
        ["/", "/services", category, path].map((item) => origin + item), path);
    }
  }
  for (const path of paths) assert.ok(inbound.has(path), "No inbound link to " + path);
  for (const image of images) {
    const response = await get(image);
    assert.equal(response.status, 200, image);
    assert.match(response.headers.get("content-type") || "", /^image\//, image);
  }
  console.log(`SEO passed for ${paths.length} pages and ${treatments.size} treatment links`);
} finally {
  await browser.close();
}
