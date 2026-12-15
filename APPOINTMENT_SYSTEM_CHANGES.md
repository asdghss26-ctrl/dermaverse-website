# Appointment workflow

15 December 2026 · Doctor dashboard update

**Release dependency** — Keep the scheduled booking form and API together. The verified production rules already require a date and slot. Restoring the old website in full would break submissions. The dashboard layout change requires no Firestore release.

## What patients see

Full name, Indian phone number, consultation reason, preferred appointment date and one of three slots are required. Only the additional message is optional. Ten national digits or the same number with 91 or +91 are accepted. The API stores ten digits and adds the country code once when opening a conversation. The success screen acknowledges a request. Only a doctor can accept it.

The native fallback uses POST and disabled controls until hydration. The endpoint only accepts JSON. It validates lengths, service titles, request ID and schedule, ignores extra client fields and always writes Pending. It enforces a 12,000-byte body limit including streamed requests. No patient information is returned to the client. The response and the upstream commit opt out of caching.

One random ID is reused while the form remains mounted. A synchronous lock prevents two concurrent submits. Firestore must create a new document and return an update time before the UI reports receipt. A timeout, conflict or missing acknowledgement keeps the inputs visible. If receipt is uncertain, retry in the same form or contact reception to check first. Reloading or using a second device generates another ID. There is no cross-device deduplication or patient history lookup.

## Document contract

| Field | Meaning and write policy |
| --- | --- |
| createdAt | Server timestamp on creation. Used for request order and alerts only. |
| preferredDate | Required Firestore timestamp representing midnight on the requested date in Asia/Kolkata. |
| preferredTimeSlot | Original request, one of Morning, Evening or Night. |
| timeSlot | Compatibility copy of the preference on new requests. Original legacy values remain in place. |
| scheduledDate | On acceptance, the exact preferredDate timestamp. Neither the creation timestamp nor today is a fallback. |
| scheduledTimeSlot | On acceptance, the requested slot. Rejection clears both scheduled fields. |
| updatedAt | Server timestamp on administrative creation or change. |
| revision | Monotonic conflict check. Missing means zero. Manual creation starts at one. |
| status | Pending, Accepted, Rejected or Archived. Archive preserves the schedule and previousStatus. Restore returns to the prior state and clears previousStatus. |
| manual | True on a doctor-created record. Excluded from new-request chimes. |
| patientName, phone, concern, message | Restricted details. Message is optional. The doctor can inspect them in the dialog. |

The clinic data lists Monday through Saturday, 10 am to 8 pm, closed Sunday. Slot 1 runs 10 am to 1 pm, Slot 2 runs 2 pm to 5 pm and Slot 3 runs 5 pm to 8 pm. Legacy Slot 1, Slot 2 and Slot 3 map to Morning, Evening and Night respectively. Unknown preferences go to Needs review. A date must be valid, open and before the end of the selected window. These are consultation windows. The clinic still manages remaining capacity, holidays and individual arrival times.

## Doctor workflow

1. Columns and Table show the patient’s name, phone number, concern, date, slot and status to the authorized doctor. Select the patient’s name to read notes and the submission time. On a confirmed appointment, expand **Appointment details** below the message. Keep the screen private. Search filters this page as you type. Press Enter or choose **Search all pages** for a full search. Find **Archived** and **Directory** under Quick Links in the sidebar. Directory includes undated and archived records. Status totals count active records across pages. Column counts apply to the visible selection.
2. Select **Accept** or **Reject** directly on a card, in a table row or in the details panel. **Accept** uses the patient’s existing choices. The transaction checks identity, status, revision, preferences and the time window in India. Firestore checks the date, slot and closing time.
3. **Reject** waits for a successful update, clears any prior schedule and closes the dialog. Rejection, archive and restore do not open WhatsApp. Archive requires confirmation. Restore preserves the previous status and schedule.
4. **Manual review required** means the request needs attention. Missing or expired dates, Sunday appointments, unknown slots and inconsistent confirmations cannot produce a draft. Check the request with the patient. If a replacement is needed, use New appointment with the agreed date and slot, then Save request or Accept. Keep the original for review or archive it. No automatic rescheduling or migration occurs.
5. For manual intake, the doctor enters a single requested date and slot once. Save request creates a pending record. Accept creates an accepted record with those same values. A failed save keeps the entries and reuses the document ID on retry.
6. If the record changed elsewhere, close and reopen it. If a save has an uncertain outcome, check the latest record before retrying. If the save succeeded but verification failed, reopen the accepted record and use Resend confirmation. Sign out on shared devices.

## WhatsApp handoff

Accept reserves a blank tab during the click so the browser can recognize a user gesture. No WhatsApp destination is loaded while the transaction is pending. On failure the temporary tab closes. After acknowledgement the dashboard reads the saved record from the server again, verifies its revision, accepted state and matching schedule, then opens a [WhatsApp click-to-chat link](https://faq.whatsapp.com/5913398998672934) for that number. The phone or computer handles the transition to the installed app or WhatsApp Web. WhatsApp can require sign-in or a handoff prompt.

The doctor checks the recipient and presses **Send** inside WhatsApp. The dashboard has no send or delivery capability. **Resend confirmation** opens another draft after a server check without rewriting the appointment. **Open WhatsApp** appears if the blank tab is blocked or closed. It uses the current tab. **Copy message** copies just the draft, with selectable text if clipboard access is denied.

The following template uses the saved patient name, a clinic-local calendar date and the selected slot’s displayed time range.

```text
Hello {patient_name},

Greetings from DERMVERSE!

Your appointment has been successfully confirmed.

Appointment Date: {appointment_date}
Appointment Time: {appointment_time}

Kindly arrive 10 minutes before your scheduled appointment.

We look forward to welcoming you.

Team DERMVERSE
```

The direct link necessarily gives WhatsApp the international phone number and encoded draft, including name, date and time. Encoding does not conceal those values. The destination can remain in browser history or provider records. No concern, message, appointment ID or other request fields are added. The dashboard constructs the URL only for the handoff, omits a tracking event and never logs the destination or draft. Use an approved device and review shared clipboard, browser sync and third-party session recording settings.

## Limits worth checking in staging

- Ordered queries exclude missing timestamps. Directory uses document ID ordering. A historical page may shift when other devices change status. Return to page one for the latest list.
- Search all pages performs an explicit batched scan and presents a snapshot. This can read every record and holds matches in memory. Use it sparingly. Count queries can briefly lag during concurrent writes.
- A newest-record listener suppresses the initial snapshot and repeated events. Bursts can coalesce, so the live list remains authoritative. Sound depends on user interaction, browser policy and device settings.
- Privacy depends on device access, approved user permissions, hosting logs, backups and clipboard handling. Confirm operational controls before use.
