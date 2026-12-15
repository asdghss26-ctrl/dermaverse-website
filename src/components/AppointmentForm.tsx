"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { AppointmentDatePicker } from "@/components/AppointmentDatePicker";
import { Send, CheckCircle2 } from "lucide-react";
import {
  clinicDate,
  nationalPhone,
  requestError,
  scheduleError,
  slots,
  type TimeSlot,
} from "@/lib/schedule";
import { clinic } from "@/data/clinic";

type Groups = { label: string; titles: string[] }[];

export function AppointmentForm({ groups }: { groups: Groups }) {
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [minDate, setMinDate] = useState("");
  const [day, setDay] = useState("");
  const [slot, setSlot] = useState<TimeSlot>();
  const pending = useRef(false);
  const requestId = useRef("");
  const success = useRef<HTMLHeadingElement>(null);
  const dateInput = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    const refresh = () => setMinDate(clinicDate());
    refresh();
    window.addEventListener("focus", refresh);
    return () => window.removeEventListener("focus", refresh);
  }, []);
  useEffect(() => {
    if (sent) success.current?.focus();
  }, [sent]);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (pending.current || !slot) return;
    const values = new FormData(event.currentTarget);
    const field = (name: string) => String(values.get(name) ?? "").trim();
    const data = {
      patientName: field("patientName"),
      phone: field("phone"),
      concern: field("concern"),
      message: field("message"),
      preferredDate: day,
      preferredTimeSlot: slot,
    };
    const invalid = requestError(data);
    if (invalid) {
      setError(invalid);
      if (!nationalPhone(data.phone))
        event.currentTarget.querySelector<HTMLInputElement>("#appointment-phone")?.focus();
      else if (scheduleError(day, slot)) dateInput.current?.focus();
      else event.currentTarget.querySelector("input")?.focus();
      return;
    }
    pending.current = true;
    setSending(true);
    setError("");
    try {
      requestId.current ||= crypto.randomUUID();
      const result = await fetch("/api/appointments", {
        method: "POST",
        cache: "no-store",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ...data, id: requestId.current }),
        signal: AbortSignal.timeout(22000),
      });
      if (result.status !== 201 || !(await result.json()).received) {
        setError(
          result.status === 409
            ? "This request may already have arrived. Please call the clinic to check."
            : "We could not verify receipt. Retry this request or call the clinic.",
        );
        return;
      }
      setSent(true);
    } catch {
      setError("We could not verify receipt. Check your connection and retry, or call the clinic.");
    } finally {
      pending.current = false;
      setSending(false);
    }
  }

  if (sent)
    return (
      <div className="border border-sand bg-cream p-6 text-center md:p-10">
        <CheckCircle2 className="mx-auto mb-5 h-10 w-10 text-forest" aria-hidden />
        <h2 ref={success} tabIndex={-1} className="font-heading text-3xl text-brown">
          Appointment request sent
        </h2>
        <p className="my-5">
          Our team will contact you by phone or WhatsApp to confirm your appointment date and time.
        </p>
        <Button
          type="button"
          onClick={() => {
            requestId.current = "";
            setDay("");
            setSlot(undefined);
            setSent(false);
          }}
        >
          Book another consultation
        </Button>
      </div>
    );

  const input =
    "block w-full min-w-0 min-h-12 border-b border-deep-green bg-transparent py-3 text-base text-brown transition-colors focus:border-forest";
  const label = "block text-xs font-medium uppercase tracking-widest text-deep-green";
  return (
    <form method="post" action="/api/appointments" onSubmit={submit} aria-busy={sending}>
      <noscript>
        Please call the clinic to request a consultation. The online form needs JavaScript.
      </noscript>
      <fieldset className="min-w-0 space-y-6" disabled={!minDate || sending}>
        <div>
          <label className={label} htmlFor="appointment-name">
            Full name *
          </label>
          <input
            className={input}
            id="appointment-name"
            name="patientName"
            autoComplete="name"
            required
            maxLength={120}
            pattern=".*\S.*"
            placeholder="Enter your full name"
          />
        </div>
        <div>
          <label className={label} htmlFor="appointment-phone">
            Phone number *
          </label>
          <input
            className={input}
            id="appointment-phone"
            name="phone"
            type="tel"
            inputMode="tel"
            autoComplete="tel"
            aria-describedby="appointment-error"
            required
            maxLength={22}
            placeholder="10 digits or +91 and number"
          />
        </div>
        <div>
          <label className={label} htmlFor="appointment-concern">
            Consultation reason *
          </label>
          <select className={input} id="appointment-concern" name="concern" required defaultValue="">
            <option value="">Select a service or concern</option>
            <option>General Consultation</option>
            {groups.map((group) => (
              <optgroup key={group.label} label={group.label}>
                {group.titles.map((title) => (
                  <option key={title}>{title}</option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
        <div>
          <label className={label} htmlFor="appointment-date">
            Preferred appointment date *
          </label>
          <AppointmentDatePicker
            id="appointment-date"
            className={input}
            value={day}
            minDate={minDate}
            buttonRef={dateInput}
            describedBy="appointment-hours appointment-error"
            onChange={(nextDay) => {
              setDay(nextDay);
              setError("");
            }}
          />
          <p id="appointment-hours" className="mt-2 text-sm">
            Monday to Saturday, India time. Our team will confirm availability.
          </p>
        </div>
        <fieldset aria-describedby="appointment-error">
          <legend className={label}>Preferred time slot *</legend>
          <div className="mt-2 grid gap-3 sm:grid-cols-3">
            {slots.map((item) => (
              <label key={item.id} className="relative cursor-pointer">
                <input
                  className="peer sr-only"
                  type="radio"
                  name="slot"
                  value={item.id}
                  required
                  checked={slot === item.id}
                  onChange={() => {
                    setSlot(item.id);
                    setError("");
                  }}
                />
                <span className="flex min-h-14 h-full flex-col justify-center border border-deep-green px-1.5 py-2.5 text-center text-sm transition-colors peer-checked:bg-forest peer-checked:text-cream peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-deep-green motion-safe:active:scale-[.98]">
                  <strong>
                    {item.label} · {item.id}
                  </strong>
                  <span className="whitespace-nowrap text-[13px]">{item.time}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>
        <div>
          <label className={label} htmlFor="appointment-message">
            Message (optional)
          </label>
          <textarea
            className={input}
            id="appointment-message"
            name="message"
            rows={3}
            maxLength={1000}
            placeholder="Any scheduling preferences?"
          />
        </div>
        <p className="text-sm">
          We use these details to arrange your consultation. Please leave out medical records and sensitive
          details.
        </p>
        <div role="alert" id="appointment-error" className="empty:hidden">
          {error && (
            <>
              {error}{" "}
              <a className="underline" href={clinic.phone.href}>
                Call the clinic
              </a>
            </>
          )}
        </div>
        <Button type="submit" size="lg" className="w-full" disabled={sending}>
          <Send className="h-4 w-4" aria-hidden />
          {sending ? "Submitting…" : "Request consultation"}
        </Button>
      </fieldset>
    </form>
  );
}
