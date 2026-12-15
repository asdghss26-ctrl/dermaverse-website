import type { Appointment } from "@/data/appointments";
import { confirmationFor, nationalPhone, rejectionFor } from "@/lib/schedule";

// Reserve a blank tab during the gesture. No patient data leaves the app during the write.
export function reserveTab() {
  let tab: Window | null = null;
  try {
    tab = window.open("about:blank", "_blank");
    if (!tab) return null;
    tab.opener = null;
    tab.document.title = "DERMVERSE";
    tab.document.body.textContent = "Checking appointment confirmation…";
    return tab;
  } catch {
    tab?.close();
    return null;
  }
}

export function openConversation(
  item: Appointment,
  tab: Window | null,
  sameTab = false,
  customMessage?: string,
) {
  const message =
    customMessage?.trim() || confirmationFor(item) || rejectionFor(item);
  const phone = nationalPhone(item.phone);
  if (!message || !phone || !navigator.onLine) return false;
  try {
    // Keep the URL out of rendered markup, analytics and application logs.
    const url = "https://wa.me/91" + phone + "?text=" + encodeURIComponent(message);
    if (sameTab) window.location.assign(url);
    else if (tab && !tab.closed && tab.location.href === "about:blank") tab.location.replace(url);
    else {
      const opened = window.open(url, "_blank", "noopener,noreferrer");
      if (!opened) return false;
    }
    return true;
  } catch {
    return false;
  }
}
