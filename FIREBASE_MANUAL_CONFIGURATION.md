# Firebase review and staging guide

**Do not release this build with the old live rules.** The root [rules template](firestore.rules) and [index definition](firestore.indexes.json) match the review copies. See the [coordinated release procedure](PRODUCTION_DEPLOYMENT_CHECKLIST.md). Nothing has been deployed.

Start with the [owner setup guide](FIREBASE_SETUP_FOR_OWNER.md). Use the [final review](FIREBASE_FINAL_REVIEW.md) for the query inventory and [staging checklist](STAGING_TEST_CHECKLIST.md) for verification.

## Configuration owner checks

1. Create or select a separate staging Firebase project with synthetic records only. Verify all four public variables for that project before building. These are NEXT_PUBLIC_FIREBASE_API_KEY, NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN, NEXT_PUBLIC_FIREBASE_PROJECT_ID and NEXT_PUBLIC_FIREBASE_APP_ID. Do not reuse a staging build for production. No privileged key belongs in a public variable. No Admin SDK key is needed here.
2. Confirm Email/Password sign-in, approved domains, doctor identity, verified email and recovery access. In a private review copy of the proposed rules substitute the exact existing approved UID and corresponding email for both placeholders. Do not broaden access to any signed-in user. The placeholders intentionally grant no real account access.
3. Compare the deployed rules and indexes with the proposal in a secure review. Preserve unrelated protections and indexes. The composite query uses appointments, collection scope, status ascending and createdAt descending. Check single-field indexing for createdAt, updatedAt and status. Wait for the index to be ready before staff testing. Emulator success cannot prove a hosted index exists.
4. Check that anonymous commits through the Google Firestore REST endpoint are permitted by staging project settings and the reviewed rules. The API uses an unauthenticated Firestore commit with an existence precondition and server timestamp transform. It cannot read patient records. A configuration requiring App Check may reject this path. Resolve that in staging without disabling any existing protection.
5. Review abuse controls. The website accepts JSON, validates fields and requests create-only writes. Anonymous Firestore creation is still possible outside the website under the rules. Only Pending public requests with a mandatory valid date, matching slot fields, restricted fields and a server timestamp are allowed. A new acceptance must match the stored request date and slot exactly. Rules check type, lengths, slot, date and phone. Both the API and the reviewed rules enforce the consultation list. Keep them synchronized when service titles change. Apply approved hosting rate limits and cost alerts, and review an attested or server-only intake design separately. A website rate limit alone cannot cover direct Firestore submissions.
6. Confirm logs, analytics, session replay, error collection and backups exclude patient inputs and query text. No analytics SDK runs in the new application code. Review any hosting integrations separately.

## Acceptance tests

| Test with synthetic data | Expected outcome |
| --- | --- |
| Anonymous valid create with both preferences and optional message omitted | One Pending record, time assigned by server |
| Missing date or slot, extra fields, public approval, invalid date, Sunday, oversize message or duplicate ID | Denied |
| Anonymous read, changed UID or unverified email | Denied |
| Doctor approval without a date or with a changed day or slot | Denied |
| Approved manual save with one valid requested window | One record, server times and revision one |
| Stale revision, identity change to a patient field, direct delete | Denied |
| Legacy record lacking schedule or createdAt | Directory access. Manually review incomplete scheduling information. Missing submission time alone does not invalidate a valid preference. |
| Archive then restore | Existing record and previous schedule preserved |
| Multiple pages and devices | No repeated subscriptions after logout, totals settle after changes, only new requests alert |

## Release and recovery

Clients built before the correction can omit preferredDate. The original public client omits preferredTimeSlot and previous admin clients do not maintain revisions. The previous rules reject new fields. Coordinate a maintenance window with phone intake, stop older clients, apply only the approved configuration and release a matching build. Do not introduce a permissive transition rule. Refresh all admin devices. If verification fails, stop online intake and return to the last approved compatible app and rules pair after a schema review. Preserve new records and reconcile pending requests privately. Never overwrite production with an emulator export.

The clinic must assign a data owner, decide retention and archive periods, restrict exports, document support escalation and approve a backup schedule. Test restoration to an isolated authorized environment, record recovery time and verify record counts and permissions. Archive is reversible and does not expire data. No deletion job, backup or export was executed.

See the [Firestore REST authentication guide](https://firebase.google.com/docs/firestore/use-rest-api), [transactions](https://firebase.google.com/docs/firestore/manage-data/transactions), [rules field validation](https://firebase.google.com/docs/firestore/security/rules-fields) and [index management](https://firebase.google.com/docs/firestore/query-data/indexing).
