# Set up a safe Firebase test site for DERMVERSE

13 December 2026 · For the clinic owner

**Start with a separate Firebase project.** Staging means a private practice copy of the site. It uses invented appointments and has its own accounts. Keep the project name and ID visible at every step. If you see the real clinic project, stop and switch projects.

Steps 5 and 6 apply only to an isolated staging project. The repository defaults to the local demo project. For production, use the [coordinated release handover](PRODUCTION_DEPLOYMENT_CHECKLIST.md).

## 1. Create the staging project

1. Open the [Firebase Console](https://console.firebase.google.com/) in the clinic’s managed Google account.
2. Choose **Create a project** or **Add project**. Use an obvious name such as **DERMVERSE Staging**. Firebase assigns a unique project ID. Record the exact ID privately.
3. Leave Google Analytics off for the test project. The workflow does not require it. Start without linking a billing account if the no-cost plan meets the clinic’s needs. Stop if a paid feature or change of plan is requested.
4. Open the project. In **Project overview**, choose the web icon or use **Project settings → General → Your apps → Add app → Web**. Register a web app named **Dermverse staging website**. Firebase Hosting is unnecessary for this setup.
5. Find **SDK setup and configuration → Config**. Leave this page available for step 7. [Firebase web setup guide](https://firebase.google.com/docs/web/setup)

## 2. Turn on email and password login

1. Select **Authentication** in the staging project. Choose **Get started** if prompted.
2. Open **Sign-in method**, select **Email/Password**, enable the password option and save. Patients do not need accounts. Leave additional providers disabled unless already required by an approved setup.
3. Under **Authentication → Settings → Authorized domains**, check the exact test hostname used for any Firebase email action or redirect. Use the host only, without a path. Keep the default Firebase action handler unless the clinic already has an approved replacement. Do not add broad domains or production addresses for convenience.
4. Check **App Check**. If enforcement is on for Authentication or Firestore, do not switch it off. The present build has no App Check token integration. Ask for a compatibility review before going further. [Password provider setup](https://firebase.google.com/docs/auth/web/password-auth) and [App Check enforcement](https://firebase.google.com/docs/app-check/enable-enforcement)

## 3. Identify the doctor and verify the email

1. In **Authentication → Users**, find the approved staging account or choose **Add user**. Use a staging mailbox controlled by the clinic and a unique test password stored in your password manager. Do not reuse the production password.
2. In that user’s row or details, find **User UID** and copy the entire value. This string identifies that particular account in that project. Also copy the email exactly as it appears. A doctor’s UID can differ between staging and production, even with the same email.
3. Verify the address. Creating a user does not by itself demonstrate inbox ownership. If the account is already verified, skip the helper. Otherwise use your approved Firebase verification flow or the optional local helper below. Only your own new staging mailbox should receive a verification email.
4. After opening the verification link, sign out of the dashboard and sign in again. Firebase needs to issue a fresh sign-in token containing the verified status. [Firebase email verification](https://firebase.google.com/docs/auth/web/manage-users)

### Optional helper for the staging mailbox

The dashboard has no button that sends a verification email. On a trusted computer with this project’s dependencies installed, open a PowerShell terminal in the repository folder. Run this command only when you want Firebase to send a verification email if the address still needs verification.

```powershell
node firebase-review/verify-staging-email.mjs
```

Enter the **staging** project ID, the staging web app’s **apiKey** from step 1, the staging user’s **UID** and their email when prompted. Check the values before typing **VERIFY**. Enter the staging account password only at the hidden terminal prompt. Press Ctrl+C to cancel. Never put the password on a command line, in a file or in chat.

The [helper](firebase-review/verify-staging-email.mjs) signs in with the supplied web settings, checks the project, UID and email, requests verification only when needed, then signs out. It does not read appointments or require a private key. It cannot tell which project the clinic calls production. Check the project yourself before entering anything. If a sign-in restriction prevents it from working, keep that protection in place. Use an approved verification flow. No live verification email was sent during local testing.

## 4. Create the database

1. Open **Firestore Database → Create database**. Use **Cloud Firestore**, Standard edition, native mode and the **(default)** database. Do not choose Realtime Database or a named second database.
2. Choose a location approved by the clinic for this project. [Database location cannot be changed later](https://firebase.google.com/docs/firestore/locations).
3. Choose **Production mode** or the locked starting rules. This is a security setting for the new staging database. You should still be in **DERMVERSE Staging**. Never choose open test rules.
4. No collection needs to be created by hand. The first valid synthetic booking creates the appointments collection. [Firestore setup](https://firebase.google.com/docs/firestore/quickstart)

## 5. Put the reviewed rules into staging

1. Open **Firestore Database → Rules** for the staging project. Save a private copy of the existing rules before replacing anything. If there are other applications, collections or custom rules here, stop and confirm this is a dedicated staging database.
2. Open [firebase-review/firestore.rules](firebase-review/firestore.rules) in your editor. Copy the entire text into the Console rules editor. Do not use the similarly named file at the repository root.
3. Change only these two pieces of text **in the Console copy**. Keep the single quote marks around each value.

| Text to find | Replace with |
| --- | --- |
| `REPLACE_WITH_APPROVED_UID` | The entire staging User UID from step 3 |
| `REPLACE_WITH_APPROVED_EMAIL` | The exact verified staging account email from step 3 |

4. Search for `REPLACE_WITH` again. There should be no matches. Check the project ID above the editor a second time. Do not include passwords, web keys, service-account JSON or private keys in rules.
5. When ready to configure the new **staging** project, choose **Publish** there. If validation fails, keep the locked rules and report the line number and redacted error. Never use a temporary allow-everyone rule.

The reviewed rules allow a valid public request to enter as Pending. Only the verified doctor account can read and manage records through the website. Archive and restore are allowed. Permanent deletion is blocked through the client. Project owners and operators with privileged cloud permissions must be managed separately.

## 6. Add the one composite index

An index lets Firestore open one status group with the newest requests first.

1. Select **Firestore Database → Indexes → Composite → Create index**. Check whether the exact index below already exists. If it does and is ready, skip creation.
2. Use **appointments** for the collection ID and **Collection** for query scope. Enter the two fields in this order, matching the capitalization.

| Position | Field | Order |
| --- | --- | --- |
| 1 | `status` | Ascending |
| 2 | `createdAt` | Descending |

3. Choose **Create** and wait for the index to finish building. Firestore handles the document-name tie-break. Leave the normal single-field indexes for status, createdAt and updatedAt enabled.
4. The [index JSON](firebase-review/firestore.indexes.json) is a reference for that form. It contains no account values. Do not paste it in the Rules editor. [Official index guide](https://firebase.google.com/docs/firestore/query-data/indexing)

## 7. Connect the staging site

Return to **Project settings → General → Your apps → staging web app → Config**. These are the four website settings.

| Website variable | Firebase web app field |
| --- | --- |
| `NEXT_PUBLIC_FIREBASE_API_KEY` | `apiKey` |
| `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN` | `authDomain` |
| `NEXT_PUBLIC_FIREBASE_PROJECT_ID` | `projectId` |
| `NEXT_PUBLIC_FIREBASE_APP_ID` | `appId` |

Use values from **one staging app**. Do not paste an entire configuration block into any one field. No extra Storage, messaging or analytics value is required. Never use a service-account file. These four public settings identify the web app. Access depends on the rules. [Firebase web key guidance](https://firebase.google.com/docs/projects/api-keys)

### First test on this computer

Use a fresh PowerShell window in the repository folder. This option leaves the existing .env.local file alone. It builds a local copy and connects it to the new staging database. Do not use the previously generated demo build. The following commands need the installed project dependencies and Node.js.

```powershell
$env:NEXT_PUBLIC_FIREBASE_API_KEY = Read-Host "Staging apiKey"
$env:NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN = Read-Host "Staging authDomain"
$env:NEXT_PUBLIC_FIREBASE_PROJECT_ID = Read-Host "Staging projectId"
$env:NEXT_PUBLIC_FIREBASE_APP_ID = Read-Host "Staging appId"
$settings = @(
  $env:NEXT_PUBLIC_FIREBASE_API_KEY
  $env:NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN
  $env:NEXT_PUBLIC_FIREBASE_PROJECT_ID
  $env:NEXT_PUBLIC_FIREBASE_APP_ID
)
if ($settings.Where({ [string]::IsNullOrWhiteSpace($_) }).Count) { throw "Missing staging value" }
$check = Read-Host "Copy the staging project ID again from the console"
if ($check -cne $env:NEXT_PUBLIC_FIREBASE_PROJECT_ID) { throw "Project mismatch" }
npm run build
if ($LASTEXITCODE -ne 0) { throw "Build failed" }
npm run start -- --hostname 127.0.0.1 --port 3188
```

Open [the local appointment form](http://127.0.0.1:3188/appointment) and [doctor dashboard](http://127.0.0.1:3188/admin). Leave the terminal open. Use Ctrl+C to stop and close the window to discard those process settings. The built files still contain staging values. Always rebuild for another environment because [Next.js embeds public variables at build time](https://nextjs.org/docs/app/guides/environment-variables).

### When a private hosted preview is approved

In the [Vercel dashboard](https://vercel.com/dashboard), use the approved project’s **Settings → Environment Variables**. Set all four staging values for **Preview** and the intended staging branch only. Leave Production untouched. Verify access protection and keep the preview out of search. After separate authorization, create a fresh preview and check that it uses the staging settings. Never promote that build to production. Use its HTTPS address for a real phone test. [Variable scopes](https://vercel.com/docs/environment-variables) and [preview protection](https://vercel.com/docs/deployment-protection)

No Firebase upgrade is required just for these steps within free quotas. A commercial clinic site on Vercel needs an eligible hosting plan. Review [costs and limits](FIREBASE_FINAL_REVIEW.md) before authorizing any purchase.

## 8. Test before inviting staff

Use [the staging checklist](STAGING_TEST_CHECKLIST.md) and synthetic data only. Submit a future weekday request, find it in the staging dashboard and confirm that the requested date and time match. Accept once. The draft should open after Firebase acknowledges the exact schedule. Reject another request and confirm no WhatsApp window opens. Verify the stored status after a refresh.

For a real WhatsApp handoff test use a **clinic-controlled dedicated test WhatsApp number** with a synthetic name and no clinical details. Do not try invented numbers on a live messaging service. On desktop, use WhatsApp Web with the approved test session. On mobile, use the private HTTPS preview and the installed app. Check the recipient and draft, then discard the draft without pressing Send. Try Resend confirmation, Copy message and the Open WhatsApp fallback with popups blocked. The URL itself contains the number, name and schedule. Keep it out of screenshots, chats, analytics and logs.

## 9. If something goes wrong

| Symptom | Safe action |
| --- | --- |
| Sign-in succeeds, appointments denied | Check staging UID, email spelling and verification. Sign out and back in. Check which rules were published. |
| Booking cannot be verified | Check the staging dashboard for an existing request before retrying. Verify the project ID, active staging rules and App Check status. Do not resubmit repeatedly. |
| Some filters fail | Check the collection scope, field spelling, order and ready state of the index. |
| No WhatsApp draft | Check for a confirmed, unexpired schedule and valid number. Reopen and try Resend, Open WhatsApp or Copy. Never substitute today’s date. |
| Wrong project, unexpected patient details or access | Stop the local server or restrict the preview immediately. Do not inspect or change records. Notify the clinic’s responsible owner privately. |

## 10. Prepare a future production release

Keep online intake on hold during any incompatible change and arrange phone intake. Obtain explicit release approval. Verify the real doctor’s production UID and verified email privately. Review current production rules, indexes, unrelated applications, provider protections and a tested recovery plan before changing anything. Use the production project’s own settings and a fresh build. Follow [the production checklist](PRODUCTION_DEPLOYMENT_CHECKLIST.md).

If the release fails, stop new submissions, keep existing records intact and return only to a reviewed compatible app and rules combination. If compatibility is uncertain, remain on phone intake. Never restore a staging database over production or loosen permissions to make an error disappear.
