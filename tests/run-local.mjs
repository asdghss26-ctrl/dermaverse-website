import assert from "node:assert/strict";
import { execFileSync, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { setTimeout as delay } from "node:timers/promises";

assert.equal(process.env.FIRESTORE_EMULATOR_HOST, "127.0.0.1:8188");
assert.equal(process.env.GCLOUD_PROJECT, "demo-dermverse");
const chrome = process.env.CHROME_PATH || [
  "C:/Program Files/Google/Chrome/Application/chrome.exe",
  "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/usr/bin/google-chrome", "/usr/bin/chromium",
].find(existsSync);
assert.ok(chrome && existsSync(chrome), "Set CHROME_PATH to the installed Chrome or Chromium executable.");

const env = {
  ...process.env,
  CHROME_PATH: chrome,
  NEXT_TELEMETRY_DISABLED: "1",
  NEXT_PUBLIC_FIREBASE_API_KEY: "demo-key",
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: "demo-dermverse.firebaseapp.com",
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: "demo-dermverse",
  NEXT_PUBLIC_FIREBASE_APP_ID: "1:123456789:web:abcdef",
};
const run = (...args) => execFileSync(process.execPath, args, { env, stdio: "inherit" });
run("tests/firestore.emulator.mjs");
run(process.env.npm_execpath, "run", "build");
run("node_modules/typescript/bin/tsc", "--noEmit");
run(process.env.npm_execpath, "run", "lint");
const server = spawn(process.execPath, [
  "node_modules/next/dist/bin/next", "start", "-H", "127.0.0.1", "-p", "3187",
], { env, stdio: ["ignore", "pipe", "inherit"] });
try {
  const ready = new Promise((resolve, reject) => {
    server.on("error", reject);
    server.once("exit", () => reject(new Error("Local Next.js server exited before startup")));
    server.stdout.on("data", (data) => {
      process.stdout.write(data);
      if (data.toString().includes("Ready in")) resolve();
    });
  });
  await Promise.race([ready, delay(30000, null, { ref: false }).then(() => {
    throw new Error("Next.js startup timed out");
  })]);
  run("tests/appointments.api.mjs");
  run("tests/browser.emulator.mjs");
  run("tests/seo.local.mjs");
} finally {
  server.kill();
}
