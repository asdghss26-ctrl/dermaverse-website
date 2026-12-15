# DERMVERSE release handover for Antigravity

**Local preparation only.** This file supersedes the earlier setup and staging reports. Production still uses the old rules. They reject the new booking fields. The new rules reject old requests without a schedule. Neither half can go live on its own.

## Verify the checkout

- Include the untracked API route, admin components, schedule helpers, tests, scripts, Firebase templates and index files with the modified app and lockfile. Review `git status --short --untracked-files=all` before publication. Exclude local settings, private rules, account identifiers, emulator logs and generated builds. Keep the existing Vercel production branch from auto-publishing the GitHub update during review.
- Use Node 24, npm, Java 21, Firebase CLI 15 and Chrome or Chromium. Set `CHROME_PATH` if Chrome is outside a standard location. Run `npm ci` and `npm test` at the repository root. The CLI can download the emulator on its first run. Leave loopback ports 8188 and 3187 free.
- The test suite uses `demo-dermverse`, fixture identities, an isolated Firestore emulator and mocked WhatsApp navigation. It builds Next.js with demo values, checks TypeScript, ESLint, the API and browser flows, and validates the sitemap, 73 canonicals and 63 treatment links. Never promote this local build.

## Before a production change

1. Keep Firebase Spark and the existing default database. Confirm the existing verified Email/Password doctor account. Rotate the previously disclosed password privately before patient use. Confirm clinic approval for images, consent and handling of booking information. Resolve commercial hosting eligibility before publication. No billing or plan change is authorized here.
2. [firestore.rules](firestore.rules) is the release template. Replace `REPLACE_WITH_APPROVED_UID` and `REPLACE_WITH_APPROVED_EMAIL` **only in a private copy outside Git**, using the exact same verified account. Keep the quotes. Compare with the latest Console rules. Preserve unrelated protections and exclude overlapping grants. The tracked config defaults to a demo project and rejects placeholder deployment. Do not deploy from this checkout.
3. Confirm the existing [composite index](firestore.indexes.json) is Enabled on `appointments`, scope Collection, `status` ascending then `createdAt` descending. Keep automatic indexes and unrelated indexes. Do not recreate the enabled index.
4. Check the four [.env.example](.env.example) values in Vercel Production against the same Firebase web app. Leave `FIRESTORE_EMULATOR_HOST` unset on the host. Rebuild from the reviewed source. If App Check is enforced, stop and check compatibility before cutover. Do not disable it. Confirm logs, analytics and replay exclude booking data and WhatsApp URLs.

## Coordinated release after separate approval

1. Save the current web release identifier and exact live rules privately. Prepare the next build without routing production traffic to it. Use synthetic data only in an isolated environment for hosted login/logout, booking, notifications, accept, reject, archive, restore and desktop/mobile draft checks. Never send test messages or create test records in production.
2. During a scheduled maintenance window, pause online booking and dashboard access, direct enquiries to the clinic phone and close old clients. Keep both paths closed until the change is complete. If the host cannot isolate them, postpone the switch.
3. With the old site out of service, apply the reviewed private rules in the correct Firebase Console and switch to the matching fresh build. Allow for [rule propagation](https://firebase.google.com/docs/firestore/security/get-started) of up to 10 minutes for existing listeners. Reload all clients and renew the doctor sign-in. Confirm the site, private-route protections and rules with non-writing checks before reopening. Monitor failures without logging patient details.

## Rollback

If booking acknowledgement, privacy, sign-in or schedule checks fail, pause intake and dashboard access again. Restore the previous compatible web release and rules together while closed **only if** they preserve privacy and handle every newer record safely. The previous email-only policy allowed deletion and lacked verification. Do not restore it unchanged. If compatibility is uncertain, stay closed and fix forward with the verified-doctor protections. Never delete, migrate or overwrite records to roll back. Retain the index. Older undated requests remain available via Directory for manual review and cannot be automatically confirmed.
