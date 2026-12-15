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
  rejectionFor,
  requestError,
  validRequestedSchedule,
  nationalPhone,
  validName,
  slots,
  type RequestFields,
  type TimeSlot,
} from "@/lib/schedule";

const field =
  "mt-1 w-full rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-normal outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600";
const button =
  "rounded-md border border-slate-300 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50";
const primary =
  "rounded-md bg-teal-700 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-teal-800";
const whatsapp =
  "inline-flex items-center justify-center gap-1.5 rounded-md bg-emerald-600 px-4 py-2 text-xs font-semibold text-white shadow-xs hover:bg-emerald-700";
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
  const message =
    item && ready && !stale && !busy && !error
      ? item.status === "Rejected"
        ? rejectionFor(item)
        : confirmationFor(item)
      : null;
  const [draftState, setDraftState] = useState<{ key: string; text: string }>({
    key: "",
    text: "",
  });
  const draftKey = `${item?.id ?? ""}:${item?.status ?? ""}:${item?.revision ?? 0}:${message ?? ""}`;
  const draft = draftState.key === draftKey ? draftState.text : (message ?? "");
  const review =
    item &&
    !item.archived &&
    (!validRequestedSchedule(item) ||
      !validName(item.patientName) ||
      !nationalPhone(item.phone) ||
      (item.status === "Accepted" && !confirmationFor(item)));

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

  const showingMessage = Boolean(item && message && !archive);
  return (
    <dialog
      ref={dialog}
      aria-labelledby="appointment-title"
      onCancel={(e) => {
        e.preventDefault();
        if (!busy) close();
      }}
      className={
        "fixed m-auto max-h-[90dvh] overflow-y-auto rounded-xl border border-slate-200 bg-white p-5 text-slate-800 shadow-xl backdrop:bg-black/50 " +
        (item ? "w-[min(32rem,94vw)] sm:p-6" : "w-[min(28rem,94vw)]")
      }
    >
      <div
        className={
          item
            ? "mb-3 flex items-center justify-between gap-3"
            : "-mx-5 -mt-5 flex items-center justify-between border-b border-slate-200 bg-slate-50 px-5 py-3.5"
        }
      >
        <div>
          <h2
            className={item ? "text-lg font-bold text-slate-900" : "text-sm font-semibold text-slate-900"}
            id="appointment-title"
          >
            {showingMessage
              ? item?.status === "Rejected"
                ? "Appointment Rejection Message"
                : "Appointment Confirmation Message"
              : item
                ? "Appointment details"
                : "Add New Appointment"}
          </h2>
          {showingMessage && item && (
            <p className="mt-0.5 text-xs text-slate-500">
              Pre-filled for {item.patientName} ({item.phone})
            </p>
          )}
        </div>
        <button
          type="button"
          aria-label="Close appointment"
          disabled={busy}
          onClick={close}
          className="shrink-0 rounded p-1 text-slate-400 hover:text-slate-600"
        >
          <X size={item ? 20 : 16} />
        </button>
      </div>
      {item && !showingMessage && <Details item={item} />}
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
          <fieldset
            className="min-w-0 space-y-4 text-xs font-semibold text-slate-700 disabled:opacity-60"
            disabled={busy || !ready}
          >
            <label className="block">
              Patient Name *
              <input className={field} name="name" required maxLength={120} />
            </label>
            <label className="block">
              Phone Number *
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
              Concern / Treatment *
              <select className={field} name="concern">
                {titles.map((title) => (
                  <option key={title}>{title}</option>
                ))}
              </select>
            </label>
            <div className="grid gap-3 min-[400px]:grid-cols-2">
              <label className="block min-w-0">
                Preferred date (IST) *
                <input className={field} type="date" name="date" required min={today} />
              </label>
              <label className="block">
                Time Slot (IST) *
                <select className={field} name="preferred" required defaultValue="">
                  <option value="" disabled>
                    Select a time
                  </option>
                  {slots.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.label} ({s.time})
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-3">
              <button type="button" className={button} onClick={close}>
                Cancel
              </button>
              <button type="submit" className={primary} value="Pending">
                Save request
              </button>
              <button type="submit" className={whatsapp} value="Accepted">
                Accept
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
                  <label className="block text-xs font-medium text-slate-600">
                    Edit message before sending on WhatsApp
                    <textarea
                      rows={10}
                      value={draft}
                      onChange={(e) => setDraftState({ key: draftKey, text: e.target.value })}
                      className="mt-1.5 w-full rounded-md border border-slate-300 bg-white p-3 font-sans text-xs leading-relaxed text-slate-800 outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600"
                    />
                  </label>
                  <p className={blocked ? "text-sm text-amber-900" : "sr-only"} role="status">
                    {blocked
                      ? "WhatsApp did not open in a new tab. Click Open WhatsApp or copy the message."
                      : "Edit the message if needed, then send on WhatsApp."}
                  </p>
                  <div className="flex flex-wrap justify-end gap-2">
                    <button className={button} onClick={close}>
                      Close
                    </button>
                    <button
                      className="inline-flex items-center justify-center gap-1.5 rounded-md border border-teal-200 bg-teal-50 px-3.5 py-2 text-xs font-semibold text-teal-800 hover:bg-teal-100"
                      onClick={async () => {
                        if (!draft.trim()) {
                          setCopy("Enter a message before copying.");
                          return;
                        }
                        try {
                          await navigator.clipboard.writeText(draft);
                          setCopy("Message copied.");
                        } catch {
                          setCopy("Select the message above and copy it manually.");
                        }
                      }}
                    >
                      <Copy size={16} className="inline" /> Copy message
                    </button>
                    {nationalPhone(item.phone) && (
                      <button
                        className={whatsapp}
                        disabled={!online || !draft.trim()}
                        onClick={() => {
                          const ok = openConversation(item, null, blocked, draft);
                          if (!ok) {
                            setBlocked(true);
                            setCopy("WhatsApp did not open. Click Open WhatsApp or copy the message.");
                          }
                        }}
                      >
                        <MessageCircle size={16} className="inline" />{" "}
                        {blocked ? "Open WhatsApp" : "Send on WhatsApp"}
                      </button>
                    )}
                  </div>
                  {copy && <p role="status">{copy}</p>}
                </>
              )}
              {item.status !== "Accepted" && !review && (
                <p className="text-sm">
                  Accept saves the requested date and slot, then opens a WhatsApp draft for you to send.
                </p>
              )}
              {showingMessage ? (
                <details className="text-xs text-slate-600">
                  <summary className="cursor-pointer font-medium">Appointment details</summary>
                  <div className="mt-3 space-y-3">
                    <Details item={item} />
                    <div className="flex flex-wrap gap-2">
                      {item.status !== "Pending" && (
                        <button className={button} onClick={() => act("Pending")}>
                          Revert to Pending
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
                    </div>
                  </div>
                </details>
              ) : (
                <div className="flex flex-wrap justify-end gap-2">
                  {item.status !== "Accepted" && (
                    <button
                      disabled={Boolean(review) || !online}
                      className={whatsapp + " disabled:opacity-50"}
                      onClick={() => act("Accepted")}
                    >
                      <Check size={14} /> Accept
                    </button>
                  )}
                  {item.status !== "Pending" && (
                    <button className={button} onClick={() => act("Pending")}>
                      Revert to Pending
                    </button>
                  )}
                  {item.status !== "Rejected" && (
                    <button
                      className="rounded-md bg-red-600 px-4 py-2 text-xs font-semibold text-white hover:bg-red-700"
                      onClick={() => act("Rejected")}
                    >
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
              )}
            </>
          )}
        </fieldset>
      )}
    </dialog>
  );
}
