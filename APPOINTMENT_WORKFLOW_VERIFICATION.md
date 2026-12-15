# Appointment workflow verification

13 December 2026 · Local production-mode Next.js build · Synthetic records only

**Local result — passed.** A patient must supply a date and slot. The doctor can accept that exact request without a second scheduling step. WhatsApp navigation occurs only after an acknowledged acceptance and a server check of the saved revision. Rejection leaves WhatsApp closed. The final Send action remains with the doctor.

**Release dependency** — The active rules have not changed. Review [the proposed rules](firebase-review/firestore.rules) and [Firebase configuration guide](FIREBASE_MANUAL_CONFIGURATION.md) before release. The current local build uses a demo project. Rebuild with the approved environment after staging.

## How the workflow was tested

Headless Chrome ran the public form against a local production-mode server. A temporary test adapter restricted the Firestore commit to the demo project and redirected it to the loopback Firestore emulator. The dashboard harness ran the actual dashboard and Firestore client with synthetic identity events and a verified test UID. The end-to-end run used the same document ID from the patient submission through acceptance and resend.

The checked-in browser regression test runs with public POST responses intercepted and seeds the emulator using the synthetic submission. All WhatsApp navigations were intercepted locally, including popup and same-tab fallback. No request was delivered to WhatsApp. No external messages or production records were involved.

| Scenario | Evidence | Result |
| --- | --- | --- |
| Required inputs | Native date and radio validation blocked missing choices. API checks rejected missing or empty date and slot, Sunday, empty name, invalid number and missing concern. | PASS |
| Optional message and Indian numbers | API accepted a request with no message and a +91 number. Verified ten-digit storage and one international prefix in the handoff. | PASS |
| Slot boundaries | Each of the three windows was valid immediately before its IST end and invalid at the end. Invalid calendar dates, Sundays, elapsed slots, month and year rollover were covered. | PASS |
| Patient retry and duplicate | Synthetic failure retained fields. Concurrent submissions were locked. Retry reused the request ID. A repeated commit returned HTTP 409. | PASS |
| Exact approval | No date or slot input appeared in the review dialog. The selected future appointment and Evening window matched the acknowledged timestamps and slot. Submitted time was different. | PASS |
| Failed and delayed writes | Injected denial kept the request Pending. Delayed commit produced no WhatsApp navigation before release. The intercepted handoff observed Accepted in Firestore. | PASS |
| Draft content | Checked the exact greeting, line breaks, patient name, selected date, displayed time range and signature. The only query key was text. No phone in the draft, reason, note or document ID. | PASS |
| Manual send | The handoff prepared a conversation. No messaging API or automated Send action exists. | PASS |
| Copy and resend | Clipboard stub received the exact draft. A second handoff was intercepted and the appointment revision stayed unchanged. | PASS |
| Popup blocked | Simulated a refused popup. Open WhatsApp and Copy message remained available. The same-tab fallback navigated to the intercepted conversation with the correct draft. | PASS |
| Reject | Dashboard showed Rejected after the write without another handoff. Rules tests independently verified persisted rejection on incomplete legacy data. | PASS |
| Legacy appointments | Undated request displayed manual review and disabled Accept. Invalid, expired, unknown and mismatched schedules were rejected in validation or rules tests. | PASS |
| Firestore constraints | Denied missing preferences, substituted dates or slots, public approval, stale updates, unverified identities, edits to patient fields and hard deletion. Verified doctor permissions, archive and restore. | PASS |
| Dashboard | Exercised manual intake, archive and restore, page search, both views, ten dialog widths, identity change and logout. Pagination and notification code remained in place. | PASS |
| Public pages | 73 unique sitemap pages passed the canonical and metadata scan with scripts disabled. Categories linked to 49 skin, 8 hair and 6 laser treatments. No broken internal page paths found. | PASS |
| Layout and accessibility | Repeated ten widths on ten routes. No sampled overflow or missing public navigation. No violations in the selected axe WCAG 2.0 and 2.1 A/AA checks. | PASS |

## Engineering checks

| Check | Local result |
| --- | --- |
| `npx tsc --noEmit` | Passed |
| `npm run lint` | Passed |
| `npm run build` | Passed, 82 generated pages. The existing prebuild check flags four outstanding image licences. |
| `node --experimental-strip-types --test tests/schedule.test.mjs` | 10 passed. Node emitted a module-type detection warning. |
| `node tests/firestore.emulator.mjs` | Passed against the review-only rules on 127.0.0.1 port 8187. |
| `node tests/browser.emulator.mjs` | Passed against the local build and isolated harness. |
| Booking JavaScript estimate | 246,136 gzip bytes compared with 245,640 before this correction and 467,758 at the original audit. The corrected build retains a 47.4% reduction from the audit. These are referenced file estimates, not field metrics. |

For the QA environment and command order see the [main report](DERMVERSE_FIX_REPORT.md). For operating instructions and the literal message template see [appointment system changes](APPOINTMENT_SYSTEM_CHANGES.md).

## Privacy and remaining verification

The [WhatsApp click-to-chat format](https://faq.whatsapp.com/5913398998672934) requires the recipient number and URL-encoded draft. The draft contains a name and appointment window. The app constructs this URL only during handoff, avoids rendering it as a tracked link, and does not log it. Encoding does not make it private from WhatsApp, browser history, sync tools or device monitoring. The clinic should verify those controls and any externally configured telemetry.

Live WhatsApp sign-in, device app association, actual delivery, mobile operating-system popup policies, production Firebase authorization and hosted indexes remain unverified. Test desktop and physical phone handoff with approved test accounts in staging. Do not send a real patient message during verification.
