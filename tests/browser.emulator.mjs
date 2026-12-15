import { initializeTestEnvironment } from "@firebase/rules-unit-testing";
import { doc, getDocFromServer, setDoc } from "firebase/firestore";
import { chromium } from "playwright-core";
import * as esbuild from "esbuild";
import assert from "node:assert/strict";
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, "127.0.0.1:8188");
let submitted;
const base = "http://127.0.0.1:3187";
const run = async (fn) => {
  const browser = await chromium.launch({ executablePath: process.env.CHROME_PATH, headless: true });
  try {
    await fn(browser);
  } finally {
    await browser.close();
  }
};
const protect = async (ctx) =>
  ctx.route("**/*", (r) => (r.request().url().startsWith("http://127.0.0.1:") ? r.continue() : r.abort()));
await run(async (browser) => {
  const ctx = await browser.newContext({ viewport: { width: 390, height: 840 }, reducedMotion: "reduce" });
  await protect(ctx);
  const page = await ctx.newPage();
  page.setDefaultTimeout(6500);
  page.on("pageerror", () => assert.fail("Unexpected browser error"));
  await page.goto(base + "/appointment");
  await page.locator("#appointment-name").fill("Synthetic QA");
  await page.locator("#appointment-phone").fill("+91 00000 00000");
  await page.locator("#appointment-concern").selectOption({ label: "General Consultation" });
  assert.equal(await page.locator("#appointment-date").evaluate((el) => el.validity.valueMissing), true);
  assert.equal(
    await page
      .locator("[name=slot]")
      .first()
      .evaluate((el) => el.validity.valueMissing),
    true,
  );
  await page.locator("#appointment-date").fill("2099-01-05");
  await page.locator("[name=slot]").first().focus();
  await page.keyboard.press("ArrowRight");
  await page.locator("#appointment-message").fill("Synthetic QA message");
  let posts = [];
  await page.route("**/api/appointments*", async (r) => {
    const q = r.request();
    assert.equal(q.method(), "POST");
    assert.ok(!q.url().includes("?"));
    posts.push(q.postDataJSON());
    if (posts.length === 1) {
      await new Promise((resolve) => setTimeout(resolve, 450));
      await r.fulfill({ status: 503, json: { received: false } });
    } else await r.continue();
  });
  await page.evaluate(() => {
    const f = document.querySelector("form");
    f.requestSubmit();
    f.requestSubmit();
  });
  await page.locator("#appointment-error").waitFor({ state: "visible" });
  assert.equal(posts.length, 1);
  assert.equal(posts[0].preferredTimeSlot, "Evening");
  assert.equal(await page.locator("#appointment-name").inputValue(), "Synthetic QA");
  assert.equal(page.url(), base + "/appointment");
  const wait = page.waitForResponse("**/api/appointments");
  await page.locator("form button[type=submit]").click();
  const resp = await wait;
  assert.equal(resp.status(), 201);
  assert.equal(posts.length, 2);
  assert.equal(posts[0].id, posts[1].id);
  submitted = posts[1];
  assert.equal(submitted.preferredDate, "2099-01-05");
  await page.getByText("Appointment request sent").waitFor();
  assert.equal(await page.evaluate(() => document.activeElement.tagName), "H2");
  await page.goto(base + "/services/skin");
  await page.locator("[aria-pressed=false]").first().click();
  await page.waitForURL("**?group=*");
  await page.locator("#category-treatment-search").fill("acne");
  await page.waitForTimeout(300);
  assert.ok(await page.locator('main a[href="/services/acne-treatment"]').isVisible());
  await page.goto(base + "/gallery");
  const opener = page.locator("main button").first();
  await opener.click();
  await page.locator("[role=dialog]").waitFor();
  await page.keyboard.press("Shift+Tab");
  assert.ok(await page.evaluate(() => !!document.activeElement.closest("[role=dialog]")));
  await page.keyboard.press("Escape");
  await page.waitForTimeout(650);
  assert.ok(await opener.evaluate((e) => e === document.activeElement));
  await page.goto(base + "/");
  await page.waitForTimeout(900);
  assert.equal(await page.locator("[data-hero-play]:visible").count(), 0);
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.getByRole("button", { name: "Pause slideshow" }).click();
  await page.getByRole("button", { name: "Resume slideshow" }).waitFor();
  console.log("flows passed");
});

await run(async (browser) => {
  const env = await initializeTestEnvironment({
    projectId: "demo-dermverse",
    firestore: { host: "127.0.0.1", port: 8188 },
  });
  const { id } = submitted;
  const ref = (db) => doc(db, "appointments", id);
  const doctor = env
    .authenticatedContext("local-doctor", { email: "doctor@example.invalid", email_verified: true })
    .firestore();
  const read = async () => (await getDocFromServer(ref(doctor))).data();
  try {
    const fields = await read();
    assert.equal(fields.status, "Pending");
    assert.equal(fields.phone, "0000000000");
    assert.equal(fields.preferredTimeSlot, "Evening");
    assert.equal(fields.timeSlot, fields.preferredTimeSlot);
    assert.equal(fields.preferredDate.toMillis(), Date.parse("2099-01-05T00:00:00+05:30"));
    assert.equal(fields.message, submitted.message);
    assert.ok(fields.createdAt.toMillis() < fields.preferredDate.toMillis());
    await env.withSecurityRulesDisabled(async (ctx) => {
      const legacy = { ...fields, patientName: "Synthetic Undated", timeSlot: "Slot 1" };
      delete legacy.preferredDate;
      delete legacy.preferredTimeSlot;
      await setDoc(doc(ctx.firestore(), "appointments", id + "-legacy"), legacy);
    });
    const ctx = await browser.newContext({
      viewport: { width: 320, height: 640 },
      reducedMotion: "reduce",
    });
    await protect(ctx);
    const page = await ctx.newPage();
    page.setDefaultTimeout(9000);
    page.on("pageerror", () => assert.fail("Unexpected browser error"));
    const output = await esbuild.build({
      stdin: {
        contents: `
 import {createRoot} from "react-dom/client"
 import App from "./src/components/admin/AdminDashboard"
 createRoot(document.getElementById('test')).render(<App titles={["General Consultation"]}/>)`,
        resolveDir: process.cwd(),
        loader: "tsx",
      },
      tsconfig: "tsconfig.json",
      jsx: "automatic",
      bundle: true,
      write: false,
      define: { "process.env.NODE_ENV": '"production"' },
      plugins: [
        {
          name: "local-auth",
          setup(build) {
            build.onResolve(
              { filter: /^(firebase\/auth|@\/lib\/firebase|\.\/firebase|next\/link)$/ },
              (args) => ({ path: args.path, namespace: "local" }),
            );
            build.onLoad({ filter: /.*/, namespace: "local" }, (args) => ({
              loader: "tsx",
              resolveDir: process.cwd(),
              contents:
                args.path === "next/link"
                  ? 'export default "a"'
                  : args.path === "firebase/auth"
                    ? `
  export const onAuthStateChanged=(auth,fn)=>{window.setIdentity=user=>fn(auth.currentUser=user); fn(auth.currentUser); return ()=>{}}
  export const signOut=()=>window.setIdentity(null)
  export const signInWithEmailAndPassword=()=>{}
  `
                    : `
    import {getFirestore,connectFirestoreEmulator} from "firebase/firestore"
    import {initializeApp} from "firebase/app"
    if(!window.clinicTest){
      const projectId="demo-dermverse", uid="local-doctor", email="doctor@example.invalid"
      const db=getFirestore(initializeApp({projectId}))
      connectFirestoreEmulator(db,"127.0.0.1",8188,{mockUserToken:{sub:uid,email,email_verified:true}})
      window.clinicTest={db, auth:{currentUser:{uid,email}}}
    }
    export const adminClient=()=>window.clinicTest
    export const isFirebaseConfigured=()=>true
  `,
            }));
          },
        },
      ],
    });
    const html = await (await fetch(base + "/admin")).text();
    const css = [...html.matchAll(/href="([^"]+\.css)"/g)]
      .map((x) => '<link rel="stylesheet" href="' + x[1] + '"/>')
      .join("");
    await page.route(/\/(?:_next|sounds)\//, async (r) =>
      r.fulfill({ response: await ctx.request.get(base + new URL(r.request().url()).pathname) }),
    );
    await page.route("http://127.0.0.1:8188/admin-harness", (r) =>
      r.fulfill({
        contentType: "text/html",
        body: "<html lang=en><title>QA</title>" + css + "<div id=test></div></html>",
      }),
    );
    await page.goto("http://127.0.0.1:8188/admin-harness");
    await page.addScriptTag({ content: output.outputFiles[0].text });
    const btn = (name) => page.getByRole("button", { name, exact: true }).first();
    await page.getByText(/Live · Page/).waitFor();
    await btn("Open sidebar").click();
    await page.keyboard.press("Escape");
    const drafts = [];
    await ctx.route("https://wa.me/**", async (route) => {
      const target = new URL(route.request().url());
      const acknowledged = await read();
      drafts.push({
        path: target.pathname,
        keys: Array.from(target.searchParams.keys()),
        text: target.searchParams.get("text"),
        status: acknowledged.status,
      });
      await route.fulfill({ status: 200, contentType: "text/html", body: "Synthetic handoff" });
    });
    const filter = page.locator("input[type=search]");
    await page.locator("main header").getByText("Doctor Dashboard", { exact: true }).waitFor();
    assert.equal(await page.locator("main").getByRole("button", { name: "Archived" }).count(), 0);
    await btn("Open sidebar").click();
    await btn("Directory").click();
    await page.getByText(/Includes undated and archived requests/).waitFor();
    await btn("All").click();
    await page.getByText(/Live · Page/).waitFor();
    await filter.fill("Synthetic Undated");
    assert.ok(await btn("Accept").isDisabled());
    await btn("Review request").click();
    await page
      .locator("dialog")
      .getByText(/Manual review required/)
      .waitFor();
    assert.ok(await btn("Accept").isDisabled());
    await btn("Close").click();
    await filter.fill("Synthetic QA");
    const card = page.locator("article").filter({ hasText: "Synthetic QA" });
    await card.getByText("General Consultation", { exact: true }).waitFor();
    assert.equal(await card.locator("a").getAttribute("href"), "tel:+910000000000");
    assert.ok((await card.innerText()).includes("5 Jan 2099"));
    assert.ok(!(await card.innerText()).includes(submitted.message));
    const accept = card.getByRole("button", { name: "Accept", exact: true });
    const reject = card.getByRole("button", { name: "Reject", exact: true });
    assert.equal(await accept.evaluate(el => getComputedStyle(el).backgroundColor), "rgb(5, 150, 105)");
    assert.equal(await reject.evaluate(el => getComputedStyle(el).backgroundColor), "rgb(220, 38, 38)");
    for (const width of [320, 390, 768, 1024, 1366]) {
      await page.setViewportSize({ width, height: 800 });
      assert.ok(await page.locator("main").evaluate((el) => el.scrollWidth <= el.clientWidth));
      assert.ok(await card.evaluate((el) => el.scrollWidth <= el.clientWidth));
      assert.equal((await accept.boundingBox()).y, (await reject.boundingBox()).y);
      const tops = await page.locator("main section h3").evaluateAll(headers =>
        headers.map(header => header.getBoundingClientRect().top));
      assert.equal(tops.length, 3);
      assert.equal(new Set(tops).size, width >= 768 ? 1 : 3);
    }
    await btn("Review request").click();
    assert.equal(await page.locator("dialog input,dialog select").count(), 0);
    await btn("Close").click();
    const commit = /documents:commit/;
    await page.route(
      commit,
      (route) =>
        route.fulfill({
          status: 403,
          json: { error: { code: 403, message: "Synthetic denial", status: "PERMISSION_DENIED" } },
        }),
      { times: 1 },
    );
    await btn("Accept").click();
    await page.getByText(/Save could not be verified/).waitFor();
    assert.equal((await read()).status, "Pending");
    assert.equal(drafts.length, 0);
    let release;
    const delay = new Promise((resolve) => {
      release = resolve;
    });
    await page.route(
      commit,
      async (route) => {
        await delay;
        await route.continue();
      },
      { times: 1 },
    );
    await btn("Accept").click();
    await page.getByText("Checking appointment…").waitFor();
    assert.ok(await card.getByRole("button", { name: "Accept" }).isDisabled());
    assert.equal(drafts.length, 0);
    assert.equal((await read()).status, "Pending");
    release();
    await page.locator("dialog pre").waitFor();
    await page.getByRole("dialog", { name: "Appointment Confirmation Message" }).waitFor();
    assert.ok(!await page.locator("dialog details").evaluate(el => el.open));
    await page.locator("dialog summary").click();
    await page.locator("dialog").getByText(submitted.message, { exact: true }).waitFor();
    await page.locator("dialog summary").click();
    const expected = `Hello Synthetic QA,

Greetings from DERMVERSE!

Your appointment has been successfully confirmed.

Appointment Date: 5 Jan 2099
Appointment Time: 2:00 PM – 5:00 PM

Kindly arrive 10 minutes before your scheduled appointment.

We look forward to welcoming you.

Team DERMVERSE`;
    const accepted = await read();
    assert.equal(accepted.status, "Accepted");
    assert.equal(accepted.revision, 1);
    assert.equal(accepted.scheduledTimeSlot, "Evening");
    assert.ok(accepted.scheduledDate.isEqual(accepted.preferredDate));
    assert.equal(await page.locator("dialog pre").textContent(), expected);
    const waitForDraft = async (count) => {
      for (let i = 0; i < 100 && drafts.length < count; i++) await page.waitForTimeout(50);
      assert.equal(drafts.length, count);
      const draft = drafts.at(-1);
      assert.ok(draft.path === "/910000000000" && draft.text === expected && draft.status === "Accepted");
      assert.deepEqual(draft.keys, ["text"]);
    };
    await waitForDraft(1);
    await page.evaluate(() =>
      Object.defineProperty(navigator, "clipboard", {
        value: {
          writeText: async (text) => {
            window.copied = text;
          },
        },
      }),
    );
    await btn("Copy message").click();
    assert.equal(await page.evaluate(() => window.copied), expected);
    await btn("Resend confirmation").click();
    await waitForDraft(2);
    assert.equal((await read()).revision, 1);
    await btn("Close").click();
    const manualName = "Synthetic Manual " + id.slice(-8);
    await filter.fill("");
    await btn("New appointment").click();
    await page.getByRole("dialog", { name: "Add New Appointment" }).waitFor();
    await page.locator("[name=name]").fill(manualName);
    await page.locator("[name=phone]").fill("0000000000");
    await page.locator("[name=preferred]").selectOption("Morning");
    await page.locator("[type=date]").fill("2099-01-05");
    await btn("Save request").click();
    await page.locator("dialog").waitFor({ state: "hidden" });
    await filter.fill(manualName);
    await btn("Reject").click();
    await page.locator("dialog").waitFor({ state: "hidden" });
    await page.locator("article").getByText("Rejected", { exact: true }).first().waitFor();
    assert.equal(drafts.length, 2);
    await page.keyboard.press("Escape");
    await page.getByText(/Live · Page/).waitFor();
    assert.ok((await page.locator("main").innerText()).includes(manualName));
    await page.locator("input[type=search]").fill(manualName);
    await btn("Archive appointment").click();
    await btn("Confirm archive").click();
    await page.locator("dialog").waitFor({ state: "hidden" });
    await btn("Archived").click();
    await btn("Review request").click();
    await btn("Restore").click();
    await page.locator("dialog").waitFor({ state: "hidden" });
    await btn("All").click();
    await btn("Table").click();
    await page.locator("table").getByText(manualName, { exact: true }).waitFor();
    await btn("Review").click();
    for (const width of [320, 375, 390, 430, 768, 820, 1024, 1280, 1440, 1920]) {
      await page.setViewportSize({ width, height: 700 });
      const [over, dialog] = await page.evaluate(() => [
        document.documentElement.scrollWidth - innerWidth,
        document.querySelector("dialog").scrollWidth - document.querySelector("dialog").clientWidth,
      ]);
      assert.equal(over + dialog, 0);
    }
    await btn("Close").click();
    await page.evaluate(() => {
      window.open = () => null;
    });
    await btn("Accept").click();
    await btn("Open WhatsApp").waitFor();
    assert.equal(drafts.length, 2);
    assert.ok(await btn("Copy message").isVisible());
    await btn("Close").click();
    await btn("Review").click();
    await page.evaluate(() => window.setIdentity({ uid: "changed", email: "test@example.invalid" }));
    await page.locator("dialog").waitFor({ state: "hidden" });
    assert.equal(await page.locator("input[type=search]").inputValue(), "");
    await page.evaluate(() => window.setIdentity(null));
    await page.locator("#doctor-email").waitFor();
    assert.equal(await page.locator("article").count(), 0);
    await page.evaluate(() => window.setIdentity({ uid: "local-doctor", email: "doctor@example.invalid" }));
    await page.getByText(/Live · Page/).waitFor();
    await filter.fill(manualName);
    await btn("Review request").click();
    await btn("Resend confirmation").click();
    await btn("Open WhatsApp").click();
    await page.getByText("Synthetic handoff").waitFor();
    assert.equal(drafts.length, 3);
    assert.ok(
      drafts[2].path === "/910000000000" &&
        drafts[2].text.startsWith("Hello " + manualName + ",") &&
        drafts[2].text.includes("10:00 AM – 1:00 PM"),
    );
    console.log("admin checks passed");
  } finally {
    await env.cleanup();
  }
});
