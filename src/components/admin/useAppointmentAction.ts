import { useEffect, useRef, useState } from "react";
import type { Appointment } from "@/data/appointments";
import { readDecision, saveAppointment, type Change } from "@/lib/appointments";
import { requestedSchedule, validRequestedSchedule, type RequestFields } from "@/lib/schedule";

export function useAppointmentAction(saved: () => void) {
  const lock = useRef(false);
  const creating = useRef("");
  const active = useRef(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);

  async function run(
    item: Appointment | null,
    action: Change | "Resend",
    manual: RequestFields | null = null,
  ) {
    if (lock.current) return;
    if (!navigator.onLine) {
      setError("Reconnect and try again.");
      return;
    }
    if (
      action === "Accepted" &&
      !(item ? validRequestedSchedule(item) : requestedSchedule(manual ?? {}))
    ) {
      setError("The requested date or slot is unavailable. Review this request with the patient.");
      return;
    }
    const key = item?.id ?? (creating.current ||= crypto.randomUUID());
    const decision =
      action === "Accepted" || action === "Rejected"
        ? action
        : action === "Resend"
          ? item?.status === "Rejected"
            ? "Rejected"
            : "Accepted"
          : null;
    lock.current = true;
    setBusy(true);
    setError("");
    let acknowledged = false;
    try {
      if (action !== "Resend") {
        await saveAppointment(key, action, item, manual);
        if (!active.current) return;
        acknowledged = true;
        saved();
        if (!decision) return { confirmed: null, blocked: false };
      }
      if (!decision) return { confirmed: null, blocked: false };
      const revision = (item?.revision ?? 0) + (acknowledged ? 1 : 0);
      const confirmed = await readDecision(key, revision, decision);
      if (!active.current) return;
      return { confirmed, blocked: false };
    } catch {
      setError(
        acknowledged || action === "Resend"
          ? "Could not verify the latest update. Reopen this request before sending."
          : "Save could not be verified. Check the current record before retrying.",
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  return { run, busy, error, setError };
}
