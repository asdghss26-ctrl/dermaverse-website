// Optional owner-operated utility. This file is outside the Next.js application.
import { createInterface } from "node:readline/promises";
import { Writable } from "node:stream";
import { initializeApp, deleteApp } from "firebase/app";
import {
  initializeAuth,
  inMemoryPersistence,
  sendEmailVerification,
  signInWithEmailAndPassword,
  signOut,
} from "firebase/auth";

async function main() {
  if (!process.stdin.isTTY || !process.stdout.isTTY) {
    throw new Error("Use an interactive terminal");
  }

  let hidden = false;
  const output = new Writable({
    write(chunk, encoding, done) {
      if (!hidden) process.stdout.write(chunk);
      done();
    },
  });
  const prompt = createInterface({ input: process.stdin, output, terminal: true, historySize: 0 });
  const ask = async (label) => (await prompt.question(label + " ")).trim();
  try {
    console.log("Use a staging account and its Firebase web app settings only. Ctrl+C cancels.");
    const projectId = await ask("Staging project ID");
    const apiKey = await ask("Staging web app apiKey");
    const uid = await ask("Staging doctor UID");
    const email = await ask("Staging doctor email");
    if (!projectId || !apiKey || !uid || !email) return;
    if (await ask("Type VERIFY to sign in and request one verification email if needed") !== "VERIFY") return;
    process.stdout.write("Staging password (hidden) ");
    hidden = true;
    const password = await prompt.question("");
    hidden = false;
    console.log();
    if (!password) return;

    const app = initializeApp({ projectId, apiKey });
    const auth = initializeAuth(app, { persistence: inMemoryPersistence });
    try {
      const { user } = await signInWithEmailAndPassword(auth, email, password);
      const { claims } = await user.getIdTokenResult();
      if (claims.aud !== projectId || user.uid !== uid || user.email !== email) {
        console.error("Project or account mismatch. No verification email requested.");
        process.exitCode = 1;
        return;
      }
      if (user.emailVerified) {
        console.log("Already verified. Use this account in the staging dashboard.");
        return;
      }
      await sendEmailVerification(user);
      console.log("Open the verification email, follow its link, then sign in again.");
    } finally {
      await signOut(auth);
      await deleteApp(app);
    }
  } finally {
    prompt.close();
  }
}

main().catch(() => {
  console.error("Verification could not be confirmed. Check the staging account and provider settings.");
  process.exitCode = 1;
});
