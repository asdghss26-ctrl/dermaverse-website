# Firebase configuration review

13 December 2026 · DERMVERSE · Phase 3 · Local working tree on `e2506c1`

**Ready for an isolated staging setup. Hold production.** The web app and dashboard are unchanged. Use the [owner guide](FIREBASE_SETUP_FOR_OWNER.md) and [staging checklist](STAGING_TEST_CHECKLIST.md). Local evidence and outstanding gates are in the [release report](RELEASE_READINESS_REPORT.md).

## Configuration boundary

| File | Purpose and disposition |
| --- | --- |
| `firestore.rules` | Final template for the updated app. Its private production copy and the updated app require a [coordinated release](PRODUCTION_DEPLOYMENT_CHECKLIST.md). |
| `firebase.json` and `.firebaserc` | The root configuration selects the root rules and index files, defaults to a demo project and guards against publishing the placeholder template. |
| [Reviewed rules](firebase-review/firestore.rules) | One doctor, one appointments collection. Replace **REPLACE_WITH_APPROVED_UID** and **REPLACE_WITH_APPROVED_EMAIL** once each in the appropriate project's private Console copy. Keep both values quoted. Neither placeholder grants a real doctor access. |
| [Reviewed index](firebase-review/firestore.indexes.json) | Matches the root composite index definition. Keep the existing enabled index and unrelated indexes. |
| [Staging verification utility](firebase-review/verify-staging-email.mjs) | Optional local owner action for a new staging identity. Uses the installed Firebase Web SDK with in-memory authentication. Outside the Next.js application. No email was sent in this review. |

Project-specific account values, billing status, hosted IAM, rules, indexes, quotas, App Check and provider settings were not retrieved. No production account, database or deployment was used. When comparing a live ruleset, review every matching block. A broader existing allow rule could still grant access. Do not replace unrelated protections.

## Compatibility review

| Operation | Old repository behavior | Reviewed candidate and residual limits |
| --- | --- | --- |
| Public intake | The allowed keys exclude preferredDate and preferredTimeSlot. Current submissions fail. Old records can omit a date and the server timestamp. | Anonymous create only, UUID-shaped document ID, exact permitted keys, Pending, request-time createdAt, valid clinic date, required preferredTimeSlot and matching timeSlot. No administrative fields. |
| Input validation | Broad phone-length check, arbitrary concern, weak name checks and no message type or length bound. | Ten national digits after app normalization, nonblank name up to 120 characters without control or line separators, one of 63 service titles or General Consultation, optional string message up to 1,000 characters. The emulator test compares the allowlist to the catalogue. Review both when changing service titles. |
| Identity and scope | Email-only control for read, update and delete. No UID or verified-email check. | Client reads and changes require the exact UID, exact email and a true email_verified claim. Signed-in users cannot use the anonymous create branch. The public route always submits anonymously. No collection other than appointments is opened. See [Auth claims](https://firebase.google.com/docs/rules/rules-and-auth). |
| Time | No database check for appointment date, closing day or slot expiry. | Timestamp at midnight Asia/Kolkata. Monday to Saturday. Morning 10 am–1 pm, Evening 2–5 pm, Night 5–8 pm. The slot must still be open or upcoming at server request time. No fallback to today or createdAt. Capacity and exceptional holidays remain clinic decisions. |
| Accept or reject | Authorised email can overwrite arbitrary fields. | Accept must copy the requested day and normalized slot. Reject clears the confirmed fields. A decision must change status and cannot rewrite a preference or patient detail. Updates require server updatedAt and an integer revision increment. [Field protection](https://firebase.google.com/docs/firestore/security/rules-fields) is based on the keys changed. |
| Manual intake | Current manual documents fail the old create schema, including Accepted records. | Only the verified doctor may set manual, revision one and both server timestamps. Save request creates Pending. Accept requires an exact matching schedule. |
| Archive and restore | Prior rules allow hard deletes and unrestricted status edits. | Hard delete denied. Archive records the previous active status. Restore must return to that status and clear previousStatus. Both operations preserve the original schedule and patient fields. Restoration is not a new approval. Expired or incomplete requests still need review. |
| Existing records | Historical rows may lack fields and use old labels. | No migration. Existing IDs need not be UUIDs. Missing revision starts at zero. Older Slot 1/2/3 and recognized time labels map to the original windows. Missing date, malformed timestamp, Sunday, expired or unknown slot cannot be accepted. The Directory reaches records missing createdAt. Nonstandard statuses or revisions may require separate supervised reconciliation. |
| Retries and conflicts | No database revision guard. | Website uses one ID per mounted request and a create-only precondition. Duplicate-ID attempts do not overwrite the original. The dashboard reads in a transaction and compares the current revision, status and request. A conflicting writer loses. Different IDs can still submit equivalent requests. There is no single-patient or single-slot capacity lock. |
| Notification and WhatsApp | Rules would allow altered timestamps or schedules. | New requests receive server time. Initial, repeated and manual alerts are suppressed by the client. After acceptance the client checks the acknowledged server revision before opening a draft. Resend does not rewrite the appointment. Rejection, archive and restore do not open a conversation. Send stays manual. |
| Legacy clients | Old intake does not supply the new required fields. Old administration may omit revisions. | A mixed rollout will cause denied writes. Plan a short coordinated intake pause and reload all admin devices. Do not broaden the new permissions for old clients. |

## Query and index inventory

The database must be the default Cloud Firestore database using the native Firebase interface. Collection name and field case matter.

| Client operation in `src/lib/appointments.ts` | Required indexing |
| --- | --- |
| All active statuses with `in`, one status with equality, or Archived, all ordered by newest request and paged with a document cursor | One composite, collection ID `appointments`, scope Collection, `status` ascending then `createdAt` descending. Default document-name tie-break follows the last sort direction. |
| Latest incoming request, limit one | Single-field createdAt descending |
| Latest administrative change, limit one | Single-field updatedAt descending |
| Three count queries | Single-field status equality, keep default indexing |
| Directory pagination and explicit all-page search | Built-in document ID order. No text-search index. Search filters records in memory in batches of 100. |
| Details, create precondition, transaction and confirmation read | Direct document access. No additional composite. |

No composite for preferredDate, scheduledDate, phone, name, concern or message is needed. Retain existing single-field indexes unless separately reviewed. Filtering by status and ordering by createdAt omits records missing those fields. Counts can include undated records, so use Directory before treating a difference as loss. See [index ordering](https://firebase.google.com/docs/firestore/query-data/index-overview), [index management](https://firebase.google.com/docs/firestore/query-data/indexing) and [emulator differences](https://firebase.google.com/docs/emulator-suite/connect_firestore). Only a hosted staging test can confirm index readiness.

## Required services and optional work

| Component | Decision for this release |
| --- | --- |
| Firebase Authentication | Required for the doctor. Enable Email/Password and verify the approved account. No public patient sign-in or Anonymous Auth provider is needed. A valid Firebase sign-in alone does not authorize records. |
| Firebase Web SDK and Firestore | Required. The existing Web SDK is used by the dashboard. The Next.js booking handler calls the unauthenticated Firestore REST commit endpoint. [REST authorization](https://firebase.google.com/docs/firestore/use-rest-api) applies Firestore rules to this request. |
| Firebase Admin SDK and private keys | Not required. No service-account key belongs in this repository or a browser setting. Privileged server libraries and Console operators have separate [IAM access](https://firebase.google.com/docs/firestore/security/rules-conditions). Restrict project membership separately. |
| Cloud Functions | Not required. The existing Next.js server route handles booking. A purely static export cannot serve the POST endpoint. |
| Environment | Exactly NEXT_PUBLIC_FIREBASE_API_KEY, NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN, NEXT_PUBLIC_FIREBASE_PROJECT_ID and NEXT_PUBLIC_FIREBASE_APP_ID from one project. The three additional Storage, messaging and measurement entries in .env.example are unused. No new runtime variables. [Firebase web keys identify a project](https://firebase.google.com/docs/projects/api-keys) and do not replace permissions. |
| App Check | No token provider or token forwarding exists in the current client or REST handoff. [Enforcement rejects unverified requests](https://firebase.google.com/docs/app-check/enable-enforcement). If already enforced for Firestore or Auth, keep it enabled and stop release until a compatible design passes staging. If unenforced, assess abuse protection before deciding whether to introduce it. Do not turn it on blindly. |
| Vercel | If used, keep Next.js server support, separate [Preview and Production variables](https://vercel.com/docs/environment-variables), a fresh build for each project and restricted staging access. The existing project needs no new paid integration solely for Firebase. Confirm the commercial hosting plan separately. |
| Firebase Blaze | No intrinsic requirement for this workflow within applicable free allowances. No plan change made. Check quotas and the cost of the chosen recovery policy before launch. |

## Abuse, privacy and billing

The endpoint requires JSON, rejects explicit cross-site requests, bounds the body to 12,000 bytes, validates the fields and writes only the expected schema. It ignores client-supplied approval fields. Its response contains no record and success requires an acknowledged create. It uses no-store and a timeout. No patient search or read API was added.

**Anonymous intake still carries a spam risk.** Anyone able to submit valid requests anonymously can create more with new IDs, including directly through Firestore. The rules now validate the catalogue too. They cannot validate ownership of a phone number, prove human intent, enforce a per-person quota or force traffic through Vercel. Review hosting rate limits, monitoring and a response plan before production. Host-only filtering does not protect direct Firestore writes. Escalate unacceptable risk for a separate attested or trusted intake design. No paid service was enabled.

Source review found generic booking status warnings and generic listener or audio warnings. The dashboard disables Firestore SDK logging. No appointment analytics, replay or WhatsApp click tracking was found in app code. The direct WhatsApp URL necessarily contains the recipient number and an encoded draft with name and schedule. It excludes concerns, notes and record IDs. Review external telemetry, request-body collection, provider logs, browser sync and clipboard policy separately. A source review cannot certify third-party log contents.

A live page can read 31 documents for 30 visible rows. Two one-record listeners, an open details listener, transaction reads, confirmation checks and three aggregate queries add work. Search all pages may read the entire collection on each use. Each connected device and reconnect adds potential usage. [Firestore billing](https://firebase.google.com/docs/firestore/pricing) includes listener changes and query work even when the UI shows a single count.

At the review date, [Firestore free quotas](https://firebase.google.com/docs/firestore/quotas) include one eligible database per project, 1 GiB storage, 50,000 reads, 20,000 writes and 20,000 deletes daily, and 10 GiB outbound transfer monthly. Managed backups, restore, point-in-time recovery, clones and TTL deletes require billing. Review [Firebase plans](https://firebase.google.com/docs/projects/billing/firebase-pricing-plans) and [Auth limits](https://firebase.google.com/docs/auth/limits) before enabling extras. No usage forecast can be made from local tests.

Vercel restricts Hobby to personal or non-commercial use under [its terms](https://vercel.com/legal/terms). For commercial clinic hosting, confirm a suitable paid plan or other approved host. [Vercel pricing](https://vercel.com/pricing) lists Pro from US$20 per month with possible usage and team charges. Actual plans and bills were not inspected.
