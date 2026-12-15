# Device sessions for the doctor portal

**Separate approval required.** No session manager was installed. The repository uses Firebase Web Auth with email and password, an auth-state observer and local sign-out. The appointment handler supports public intake only. There is no server-issued device credential, Firebase Admin SDK dependency, session registry or server-side revocation check.

## Intended behavior

Allow any number of approved device logins. Show a live count and list with a current-device marker, a user-editable device label, creation time, approximate last activity and expiry in India time. Distinguish signed-in sessions from online devices. Multiple tabs sharing one browser profile share one session. Do not fingerprint devices or collect appointment details, precise location or raw user-agent strings.

## Proposed architecture

1. Keep Firebase sign-in. A dedicated server endpoint verifies a fresh ID token, revocation state, approved identity, origin and CSRF token. Require recent reauthentication for session issuance and revocation. Reject replay of old authentication events after remote logout. Do not allow a silent token refresh to mint a replacement session.
2. Issue a high-entropy opaque device secret in a Secure, HttpOnly, SameSite host-only cookie. Store only its digest alongside a random session ID, UID, label, issuedAt, authenticatedAt, lastActiveAt, idle and absolute expiry, and revokedAt. Use server time. Rotate on reauthentication. Return only safe session metadata and a current flag derived on the server.
3. Route **every** private read, write, count, search and realtime subscription through an authorized server boundary. Check the cookie, device state, UID, verified account, expiry and account-level revocation on every request. Deny direct browser Firestore access to private data and session records at cutover. A persistent Firebase browser token could otherwise bypass individual revocation. Preserve the public create-only path independently.
4. Use authenticated server-sent events or another hosting-supported secure stream for session lists and dashboard updates. Subscribe to revocation as well as data changes. Close revoked streams immediately, recheck state before sending data, check on reconnect and enforce a maximum stream lifetime. Use no-store responses. Fail closed on unavailable authorization state.
5. Count unrevoked, unexpired sessions for the approved UID. Update on changes and schedule refresh at the nearest expiry even if there is no database write. Throttle activity writes and combine tabs. Show last activity as approximate. Choose the heartbeat, idle limit and absolute lifetime with the clinic.
6. Revoke one owned session transactionally by ID. To sign out all others, advance a per-user generation and move only the current session into the new generation atomically. Deny prior generations immediately, close affected streams, clear local views on rejection and require fresh credentials. Check generation and session state inside sensitive write transactions to limit races. Account-wide token revocation is a separate emergency operation.
7. Enforce expiry during authorization regardless of eventual cleanup. Use a scheduled restricted job or TTL for expired and revoked documents after the agreed retention period. Audit only event type, timestamp and non-secret identifiers. Never log tokens, cookie values or patient data.

## Dependencies and release gates

- Approve a server-only Admin SDK, managed credentials with least privilege, secure secret storage, protected session store, scheduled cleanup, hosting support for long-lived streams, rate limits and incident monitoring. Review Admin SDK access explicitly because privileged access bypasses Firestore client rules.
- Decide identity recovery, second factor, idle policy, browser-close behavior and session history retention. Require fresh interactive login during cutover.
- Test four or more concurrent devices, shared tabs, account change, direct access denial, one-device revocation, revoke-others races, token refresh, suspended/offline clients, stream disconnection, lost cookies, expiry before TTL and recovery after a server outage. Confirm no revoked client can read, write or resubscribe.
- Stage the server boundary with synthetic data. Cut over the app and client rules together under a maintenance plan. Roll back only to an approved access model. Do not ship a client-only session counter as a security control.

References include [Firebase session management](https://firebase.google.com/docs/auth/admin/manage-sessions) and [server cookies](https://firebase.google.com/docs/auth/admin/manage-cookies).
