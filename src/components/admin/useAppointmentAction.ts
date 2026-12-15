import { useEffect, useRef, useState } from "react";
import type { Appointment } from "@/data/appointments";
import { readAccepted, saveAppointment, type Change } from "@/lib/appointments";
import { requestedSchedule, type RequestFields } from "@/lib/schedule";
import { openConversation, reserveTab } from "./whatsapp";

export function useAppointmentAction(saved: () => void) {
  const lock = useRef(false);
  const pendingTab = useRef<Window | null>(null);
  const creating = useRef("");
  const active = useRef(true);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      pendingTab.current?.close();
      pendingTab.current = null;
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
    if (action === "Accepted" && !requestedSchedule(item ?? manual ?? {})) {
      setError("The requested date or slot is unavailable. Review this request with the patient.");
      return;
    }
    const key = item?.id ?? (creating.current ||= crypto.randomUUID());
    const handoff = action === "Accepted" || action === "Resend";
    lock.current = true;
    setBusy(true);
    setError("");
    let acknowledged = false;
    if (handoff) pendingTab.current = reserveTab();
    try {
      if (action !== "Resend") {
        await saveAppointment(key, action, item, manual);
        if (!active.current) return;
        acknowledged = true;
        saved();
        if (!handoff) return { confirmed: null };
      }
      const revision = (item?.revision ?? 0) + (acknowledged ? 1 : 0);
      const confirmed = await readAccepted(key, revision);
      if (!active.current) return;
      const opened = openConversation(confirmed, pendingTab.current);
      if (opened) pendingTab.current = null;
      return { confirmed, blocked: !opened };
    } catch {
      setError(
        acknowledged || action === "Resend"
          ? "Could not verify the latest confirmation. Reopen this request before resending."
          : "Save could not be verified. Check the current record before retrying.",
      );
    } finally {
      pendingTab.current?.close();
      pendingTab.current = null;
      lock.current = false;
      setBusy(false);
    }
  }
  return { run, busy, error, setError };
}
