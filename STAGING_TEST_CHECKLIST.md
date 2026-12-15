# DERMVERSE staging acceptance checklist

13 December 2026 · All boxes refer to **hosted staging** and remain open until actually observed. Local checks are recorded in the [release report](RELEASE_READINESS_REPORT.md).

Record the test date, build identifier, browser, device type, pass or fail and reviewer initials. Keep the private project identifier in the owner’s own records. Never paste account identifiers, contact information, passwords, API values, message URLs or patient content into an issue or screenshot.

## A. Confirm isolation before entering data

- [ ] Follow [the owner guide](FIREBASE_SETUP_FOR_OWNER.md). The preview and all four environment values belong to the separate staging project. The production site and production settings are unchanged.
- [ ] Restrict the test site to the approved testers. Confirm preview access restrictions and that it will not be indexed. Rebuild after changing variables.
- [ ] Open the staging Console. Confirm the intended verified UID and email were substituted in the staged rules. No placeholder remains. Retain the previous rules privately.
- [ ] The appointments collection index shows status ascending then createdAt descending and is ready. The single-field indexes needed by the dashboard are available.
- [ ] Check App Check, sign-in restrictions, API key restrictions and IAM. Do not disable any existing controls. If a valid staging request is rejected, resolve the cause before proceeding.
- [ ] Use invented names and synthetic notes. Only for a live chat handoff, use a dedicated clinic-controlled test WhatsApp account as the destination. Never send messages. Do not click through to a random real number.

## B. Patient request

- [ ] Visit /appointment. Full name, phone, consultation reason, preferred date and slot are required. Message is optional. Try each missing field. No record should be created.
- [ ] Try a past day, Sunday and an already-ended slot for today in India time. Expect rejection. Use a future Monday through Saturday for success.
- [ ] Submit one request for each window. Expect Morning 10 am–1 pm, Evening 2–5 pm and Night 5–8 pm. Test a national number and a +91 number. Both store ten digits. Include a recognizable synthetic note on one request and omit the message on another.
- [ ] Double-click one submission. Expect a single Pending document for that request ID. Compare preferredDate in India time and the two slot fields. No approved schedule should be prefilled.
- [ ] Interrupt the network before submitting. Check retained fields and an honest error. Verify receipt before retrying the same form. Do not count a new request after reloading as a retry.
- [ ] Check that success means the request was received. No patient fields appear in the address bar, analytics or error logs. The submission endpoint has no patient-list capability.

## C. Authentication and privacy

- [ ] The signed-out dashboard shows only the login experience. An unrelated staging identity and an unverified identity cannot read, list, count or change appointments. A successful sign-in alone does not count as access.
- [ ] Confirm public and ordinary user denials using synthetic fixtures in the emulator or Rules Playground. Check attempted read, list, approval, update, archive, delete and a create with a substituted status or schedule. Do not use a privileged Console data edit as a client-permission test.
- [ ] The approved verified doctor can load the live page and open details. Other dashboard surfaces and notifications omit patient names, phones, reasons and notes. A failed query displays an error separately from empty results.
- [ ] Sign out and change identities. The previous drawer, search, list and subscriptions clear. Reload and verify denied users cannot see cached records.

## D. Decisions and WhatsApp

- [ ] Open a request submitted on a different day from its requested appointment. Review shows all patient details and both preferences. There is no second schedule input for approval.
- [ ] Accept once. Verify Accepted, updatedAt, revision and the exact saved day and slot after a reload. A blank tab may wait for verification. WhatsApp must not receive a destination before the save succeeds.
- [ ] On desktop, inspect the draft with the approved test recipient in WhatsApp Web. On an actual phone, repeat through the private HTTPS preview and the installed app. Verify the country code appears once, compare the name, date and displayed slot with [the exact template](APPOINTMENT_SYSTEM_CHANGES.md), and discard the draft. Do not press Send.
- [ ] Verify consultation reason, note and document ID are absent from the draft. No tracking event or application log includes the recipient URL or message. Keep browser history and clipboard under clinic control.
- [ ] Verify Copy message. Block popup windows and test Open WhatsApp. Reopen an accepted item and use Resend confirmation. No extra record or revision should appear. Discard all test drafts.
- [ ] Reject another request. Check Rejected after refresh with no confirmed schedule and no WhatsApp handoff.
- [ ] If the request expires before approval, verify acceptance is blocked. Simulate a failed approval and confirm there is no external handoff. Reconnect and recheck the saved state.
- [ ] On two authorized devices, open the same pending request. Make conflicting decisions. Only one change may succeed against that revision. Reopen the record on the losing device.

## E. Operations

- [ ] Create a manual pending request and a manual acceptance with valid preferences. Confirm one document per ID, a server timestamp, correct confirmed fields and no public-request notification for manual entries.
- [ ] Cancel an archive, then confirm it. Verify that Archived includes the record and active totals exclude it. Restore and verify the original status, schedule and patient information. No hard delete or automatic chat.
- [ ] Use only synthetic historical fixtures. Verify undated requests in Directory, unknown slots under review, legacy Slot 1/2/3 mapping and no generated schedule from submission time. Use the emulator if creating malformed fixtures in staging would require weakening permissions.
- [ ] With more than 30 records, verify Next and Previous, page search, Search all pages, Directory, every status, Kanban and Table. Check aggregate counts after data settles. No missing-index errors. Explicit all-page search is a snapshot and can read the collection.
- [ ] Check generic real-time alerts after interacting with the dashboard. Opening existing history, switching pages or signing back in should not replay old alerts. Confirm sound on intended devices.
- [ ] Review database usage after multiple sign-ins, searches and reconnects. Set an incident owner for unexpected submissions. Verify the approved backup and recovery procedure without exporting patient data to staging.

## F. Release decision

- [ ] Resolve the image and clinic-content approvals in the [production checklist](PRODUCTION_DEPLOYMENT_CHECKLIST.md). Verify privacy, retention, cost controls, recovery and appropriate hosting terms.
- [ ] Review production rules and indexes privately, prepare production-specific replacements, arrange an intake pause and identify an approved rollback combination. Obtain explicit deployment authorization separately.
- [ ] After an authorized release, check the intended HTTPS host, public headers, canonical tags, robots and sitemap. Keep synthetic staging data out of production.

Stop on unexpected access, real patient data, wrong project, a substituted schedule, an unacknowledged success or a handoff to the wrong recipient. Restrict staging, preserve evidence without patient content and escalate privately.
