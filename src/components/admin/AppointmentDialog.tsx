"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { Check, Copy, MessageCircle, X } from "lucide-react";
import type { Appointment } from "@/data/appointments";
import { openConversation } from "./whatsapp";
import { useAppointmentAction } from "./useAppointmentAction";
import { watchDetails, type Change } from "@/lib/appointments";
import {
  clinicDate,
  clinicZone,
  confirmationFor,
  displayDate,
  requestError,
  requestedSchedule,
  nationalPhone,
  validName,
  slots,
  type RequestFields,
  type TimeSlot,
} from "@/lib/schedule";

const field = "mt-1 w-full min-h-11 rounded-md border border-slate-400 bg-white px-3 text-base";
const button =
  "min-h-11 rounded-md border border-slate-400 bg-white px-3 text-sm font-medium text-slate-800 hover:bg-slate-100";
const primary = "min-h-11 rounded-md bg-teal-800 px-4 text-sm font-semibold text-white hover:bg-teal-900";
const slotLabel = (id: TimeSlot | null) => slots.find((s) => s.id === id)?.time ?? "Needs review";

function Details({ item }: { item: Appointment }) {
  const fields = [
    ["Patient", item.patientName],
    ["Phone", item.phone],
    ["Concern", item.concern],
    ["Message", item.message || "None"],
    [
      "Requested",
      item.createdAt
        ? new Date(item.createdAt).toLocaleString("en-IN", { timeZone: clinicZone }) + " IST"
        : "Unknown",
    ],
    ["Preferred date", displayDate(item.preferredDate)],
    ["Preferred slot", slotLabel(item.preferredTimeSlot)],
    ["Confirmed date", displayDate(item.scheduledDate)],
    ["Confirmed slot", item.scheduledTimeSlot ? slotLabel(item.scheduledTimeSlot) : "Not set"],
    ["Status", item.archived ? "Archived" : item.status],
  ];
  return (
    <dl className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] gap-2 text-sm">
      {fields.map(([label, value]) => (
        <div key={label} className="contents">
          <dt className="font-semibold">{label}</dt>
          <dd className="whitespace-pre-wrap [overflow-wrap:anywhere]">{value}</dd>
        </div>
      ))}
    </dl>
  );
}

export function AppointmentDialog({
  selected,
  titles,
  close,
  saved,
  initialBlocked = false,
  confirmArchive = false,
}: {
  selected: Appointment | "new";
  titles: string[];
  close: () => void;
  saved: () => void;
  initialBlocked?: boolean;
  confirmArchive?: boolean;
}) {
  const initial = selected === "new" ? null : selected;
  const dialog = useRef<HTMLDialogElement>(null);
  const { run, busy, error, setError } = useAppointmentAction(saved);
  const [item, setItem] = useState(initial);
  const [id, setId] = useState(initial?.id);
  const [ready, setReady] = useState(!initial);
  const [archive, setArchive] = useState(confirmArchive);
  const [blocked, setBlocked] = useState(initialBlocked);
  const [copy, setCopy] = useState("");
  const [revision, setRevision] = useState(initial?.revision ?? 0);
  const [now, setNow] = useState(() => new Date());
  const today = clinicDate(now);
  const [online, setOnline] = useState(true);
  useEffect(() => {
    const element = dialog.current!;
    const opener = document.activeElement as HTMLElement | null;
    element.showModal();
    const update = () => {
      setNow(new Date());
      setOnline(navigator.onLine);
    };
    update();
    window.addEventListener("offline", update);
    window.addEventListener("online", update);
    const tick = window.setInterval(update, 15000);
    return () => {
      element.close();
      opener?.focus();
      window.clearInterval(tick);
      window.removeEventListener("offline", update);
      window.removeEventListener("online", update);
    };
  }, []);
  useEffect(() => {
    if (!id) return;
    return watchDetails(id, (current) => {
      setReady(Boolean(current));
      if (current) setItem(current);
    });
  }, [id]);

  const stale = item && item.revision !== revision;
  const message = item && ready && !stale && !busy && !error ? confirmationFor(item, now) : null;
  const review =
    item &&
    !item.archived &&
    (!requestedSchedule(item, now) ||
      !validName(item.patientName) ||
      !nationalPhone(item.phone) ||
      (item.status === "Accepted" && !confirmationFor(item, now)));

  async function act(action: Change | "Resend", manual: RequestFields | null = null) {
    if (!ready || stale) return;
    setCopy("");
    const result = await run(item, action, manual);
    if (!result) return;
    if (!result.confirmed) {
      close();
      return;
    }
    setItem(result.confirmed);
    setId(result.confirmed.id);
    setRevision(result.confirmed.revision);
    setReady(true);
    setNow(new Date());
    setBlocked(result.blocked);
  }

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const data = new FormData(e.currentTarget);
    const manual = {
      patientName: String(data.get("name")).trim(),
      phone: String(data.get("phone")).trim(),
      concern: String(data.get("concern")),
      preferredDate: String(data.get("date")),
      preferredTimeSlot: data.get("preferred") as TimeSlot,
    };
    const issue = requestError(manual);
    if (issue) {
      setError(issue);
      return;
    }
    const button = (e.nativeEvent as SubmitEvent).submitter;
    void act(button?.getAttribute("value") === "Accepted" ? "Accepted" : "Pending", manual);
  }

  return (
    <dialog
      ref={dialog}
      aria-labelledby="appointment-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
      className="fixed m-auto w-[min(32rem,94vw)] max-h-[90dvh] overflow-y-auto rounded-xl bg-white p-5 text-slate-800 shadow-xl backdrop:bg-black/50"
    >
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-lg" id="appointment-title">
          {item ? "Appointment details" : "New appointment"}
        </h2>
        <button
          type="button"
          aria-label="Close appointment"
          disabled={busy}
          onClick={close}
          className="grid size-11 shrink-0 place-items-center"
        >
          <X size={20} />
        </button>
      </div>
      {item && <Details item={item} />}
      {!ready && (
        <p role="status">
          Waiting for the current appointment. If it remains unavailable, close and refresh.
        </p>
      )}
      {!online && <p role="status">Offline. Reconnect before saving.</p>}
      {error && (
        <p role="alert" className="my-3 text-red-800">
          {error}
        </p>
      )}
      {stale && !busy && (
        <p role="alert" className="mt-4">
          The request changed. Reopen it to review the latest details.
        </p>
      )}
      {review && (
        <p role="alert" className="mt-4 text-amber-900">
          Manual review required. Check the date, slot and contact details with the patient before creating a
          new request.
        </p>
      )}
      {busy && (
        <p role="status" className="mt-4">
          Checking appointment…
        </p>
      )}
      {!item ? (
        <form method="post" onSubmit={submit} className="mt-4">
          <fieldset className="min-w-0 space-y-3 disabled:opacity-60" disabled={busy || !ready}>
            <label className="block">
              Patient name
              <input className={field} name="name" required maxLength={120} />
            </label>
            <label className="block">
              Mobile number
              <input
                className={field}
                name="phone"
                type="tel"
                required
                maxLength={22}
                placeholder="10 digits or +91 and number"
              />
            </label>
            <label className="block">
              Consultation reason
              <select className={field} name="concern">
                {titles.map((title) => (
                  <option key={title}>{title}</option>
                ))}
              </select>
            </label>
            <label className="block">
              Preferred date (IST)
              <input className={field} type="date" name="date" required min={today} />
            </label>
            <label className="block">
              Preferred slot (IST)
              <select className={field} name="preferred" required defaultValue="">
                <option value="" disabled>
                  Select a time
                </option>
                {slots.map((s) => (
                  <option key={s.id} value={s.id}>
                    {s.label} · {s.id} · {s.time}
                  </option>
                ))}
              </select>
            </label>
            <div className="flex flex-wrap gap-2">
              <button type="submit" className={button} value="Pending">
                Save request
              </button>
              <button type="submit" className={primary} value="Accepted">
                Accept
              </button>
              <button type="button" className={button} onClick={close}>
                Cancel
              </button>
            </div>
          </fieldset>
        </form>
      ) : (
        <fieldset
          disabled={busy || !ready || Boolean(stale)}
          className="mt-4 min-w-0 space-y-3 disabled:opacity-60"
        >
          {archive ? (
            <>
              <p role="alert">Archive this request? You can restore it from Archived.</p>
              <button className={primary} onClick={() => act("Archive")}>
                Confirm archive
              </button>{" "}
              <button className={button} onClick={() => setArchive(false)}>
                Cancel
              </button>
            </>
          ) : item.archived ? (
            <>
              <p>Restore this request to its previous status?</p>
              <button className={primary} onClick={() => act("Restore")}>
                Restore
              </button>
            </>
          ) : (
            <>
              {message && (
                <>
                  <pre className="whitespace-pre-wrap rounded-md bg-slate-100 p-3 font-sans text-sm">
                    {message}
                  </pre>
                  <p className="text-sm" role="status">
                    {blocked
                      ? "WhatsApp did not open. Open it in this tab or copy the message."
                      : "Check the recipient and draft in WhatsApp. Only you can send it."}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {nationalPhone(item.phone) &&
                      (blocked ? (
                        <button
                          className={primary}
                          disabled={!online}
                          onClick={() => {
                            if (!openConversation(item, null, true))
                              setCopy("Check the connection and schedule before trying again.");
                          }}
                        >
                          <MessageCircle size={16} className="inline" /> Open WhatsApp
                        </button>
                      ) : (
                        <button className={primary} disabled={!online} onClick={() => act("Resend")}>
                          <MessageCircle size={16} className="inline" /> Resend confirmation
                        </button>
                      ))}
                    <button
                      className={button}
                      onClick={async () => {
                        if (!confirmationFor(item)) {
                          setCopy("Check the appointment schedule.");
                          return;
                        }
                        try {
                          await navigator.clipboard.writeText(message);
                          setCopy("Message copied.");
                        } catch {
                          setCopy("Select the message above and copy it manually.");
                        }
                      }}
                    >
                      <Copy size={16} className="inline" /> Copy message
                    </button>
                  </div>
                  <p role="status">{copy}</p>
                </>
              )}
              {item.status !== "Accepted" && !review && (
                <p className="text-sm">
                  Accept saves the requested date and slot, then opens a WhatsApp draft for you to send.
                </p>
              )}
              <div className="flex flex-wrap gap-2">
                {item.status !== "Accepted" && (
                  <button
                    disabled={Boolean(review) || !online}
                    className={primary + " disabled:opacity-50"}
                    onClick={() => act("Accepted")}
                  >
                    <Check className="inline" size={16} /> Accept
                  </button>
                )}
                {item.status !== "Rejected" && (
                  <button className={button} onClick={() => act("Rejected")}>
                    Reject
                  </button>
                )}
                <button className={button} onClick={() => setArchive(true)}>
                  Archive
                </button>
                <button className={button} onClick={close}>
                  Close
                </button>
              </div>
            </>
          )}
        </fieldset>
      )}
    </dialog>
  );
}
