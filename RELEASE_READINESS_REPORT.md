# DERMVERSE release readiness

This is the historical Phase 3 snapshot. Follow the [current Antigravity handover](PRODUCTION_DEPLOYMENT_CHECKLIST.md) for the final repository configuration and test command.

13 December 2026 · Phase 3 · Local working tree on baseline `e2506c1`

**Decision — ready to configure staging. Production is on hold.** The corrected booking and WhatsApp workflow, UI, SEO implementation, application dependencies and active Firebase targets were preserved. No deployment, commit, push, live patient access, real WhatsApp message, verification email or paid resource creation occurred.

## What changed

- [Final Firebase review](FIREBASE_FINAL_REVIEW.md) compares the active repository target with the candidate, maps every query and explains security, configuration, costs and remaining risks.
- [Reviewed rules](firebase-review/firestore.rules) now enforce the site’s consultation list, limit anonymous intake to the expected create format, tighten manual creation and recognize older time labels. They retain verified doctor-only management, exact scheduling, immutable patient fields, revision checks, archive and restore. The [index definition](firebase-review/firestore.indexes.json) already covered the required queries and was retained.
- [Owner setup guide](FIREBASE_SETUP_FOR_OWNER.md) walks through the Console and the four public variables. An optional [local verification utility](firebase-review/verify-staging-email.mjs) is available for a new staging mailbox. It does not run as part of the site.
- [Staging checklist](STAGING_TEST_CHECKLIST.md) separates hosted work from local evidence. [Emulator regression tests](tests/firestore.emulator.mjs) now cover the catalogue, index shape, anonymous and unauthorized access, legacy labels, decisions and query behavior.

## Local verification

| Check | Result | Evidence and limits |
| --- | --- | --- |
| Production-mode build | PASS | Next.js 16.4.6 generated 82 pages with synthetic Firebase settings. The licence precheck still warns about four hero photographs. Rebuild for each actual environment. |
| TypeScript and ESLint | PASS | `npx tsc --noEmit` and `npm run lint` both returned zero. |
| Scheduling and catalogue | PASS | All 10 tests passed. India-time boundaries, exact confirmation, unknown and expired slots, dates, country code, revision, alert filtering and all 63 services. Node emitted a module type detection warning. |
| Baseline comparison | INCOMPATIBLE | Loaded the original rules in a separate emulator project with a synthetic account address. They rejected the corrected request, admitted an undated old request and allowed an unverified identity matching the email to read it. No assertion about live rules. |
| Proposed Firestore rules | PASS | Guest read, list, count, change, manual create and delete denied. Wrong UID, wrong email and unverified identities denied. Verified doctor operations succeeded. Invalid or substituted schedules, unexpected fields, off-list concern, data edits and stale revisions failed. |
| Data integrity | PASS | The stored confirmed day and slot matched all three requests. Two competing writes against one revision produced one success. Archive and restore retained data. Legacy aliases, missing dates, unknown slots and documented review paths were exercised. |
| Query compatibility | PASS locally | Added 32 synthetic requests, checked aggregate count change, 31-row lookahead, cursor continuity, filtered queries, ID-ordered directory, missing timestamps and a live insertion. Hosted composite index readiness is unverified. |
| Browser suite | PASS | Chrome public form retry, keyboard controls, disabled acceptance for undated records, delayed and failed approval, verified recipient and exact draft, copy, resend, blocked-popup fallback, rejection, archive, restore, both views and identity clearing. Auth events were synthetic. |
| Additional local API and browser pass | PASS | A temporary adapter redirected only the demo project’s REST commit to the loopback emulator. Eight invalid payloads returned 400. A valid +91 request without a message returned 201 and its duplicate returned 409. A separate browser run followed the same request from the real local route through the dashboard and intercepted handoff. No WhatsApp traffic was delivered. |
| Public pages | PASS | 73 unique sitemap URLs returned 200 and passed the canonical, title, description and internal-link checks with scripts disabled. 49 Skin, 8 Hair and 6 Laser links reached all 63 treatments. No unknown internal page paths. See the [URL table](SEO_VERIFICATION_REPORT.md). |
| Responsive checks | PASS | 10 routes × 10 viewport widths, 320–1920px. No sampled width or navigation failures and no violations in the selected axe checks. Physical phones remain a staging test. |
| Verification helper | PASS offline | Syntax and five mock paths covering cancel, existing verification, mismatch, request and sign-in failure. No real login, mailbox delivery or App Check behavior was tested. |

Local QA used a separate tool directory, a loopback Firestore emulator with synthetic projects and a local Next.js server. The repository’s [test setup notes](DERMVERSE_FIX_REPORT.md) describe the tools. Run the following in order with the test server, emulator and QA paths prepared. The tests intentionally load test-only rules into the emulator. Do not point them at a hosted project.

```powershell
node --experimental-strip-types --test tests/schedule.test.mjs
node --experimental-strip-types tests/firestore.emulator.mjs
node tests/browser.emulator.mjs
```

## What the owner needs to do

1. Set up a separate Firebase staging project. Register the web app, enable Email/Password, verify the staging doctor, create the default database, substitute the UID and email in the private rules copy and add the composite index.
2. Set the four public variables together for staging only. Review current App Check enforcement, project permissions and deployment protection. The clinic’s direct anonymous intake remains susceptible to repeated valid submissions. Approve abuse controls, usage monitoring and a response plan.
3. Run the staging checklist using authorized synthetic data and controlled devices. Confirm physical WhatsApp routing without sending. Verify that hosting logs, analytics and replay tools exclude appointment inputs and WhatsApp links.
4. Confirm the production account and recovery process, plan coverage, image licences, clinical content and privacy sign-off. Pause old intake during an approved coordinated release. Never combine the old rules with this app or restore a prior app blindly over new records.

**Information needed from you now** — none for local preparation. Keep the doctor UID, email and web settings private to the setup. For later review, a redacted checklist result, any failing step, App Check enforcement status and confirmation of hosting-plan eligibility are sufficient. Never send passwords, private keys, tokens, patient data or full WhatsApp URLs.

## Cost and work that can wait

No new paid infrastructure was added. [Firebase Spark](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans) can support this workflow within [applicable limits](https://firebase.google.com/docs/firestore/quotas). Managed recovery features and higher usage can require billing. Verify the clinic’s chosen recovery policy before launch. A commercial clinic must use an appropriate hosting plan. [Vercel terms](https://vercel.com/legal/terms) restrict Hobby and [current pricing](https://vercel.com/pricing) lists Pro from US$20 per month. The actual subscription was not checked.

Device session management, a server-only intake redesign, automated retention jobs and optimized large-directory search remain separate decisions. They can wait if access, recovery, abuse and cost risks are addressed for launch. Existing enforcement that blocks valid requests cannot wait. Do not turn off a protection to make staging pass.
