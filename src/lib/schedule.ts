export const slots = [
  { id: "Morning", label: "Slot 1", time: "10:00 AM – 1:00 PM", end: 13 },
  { id: "Evening", label: "Slot 2", time: "2:00 PM – 5:00 PM", end: 17 },
  { id: "Night", label: "Slot 3", time: "5:00 PM – 8:00 PM", end: 20 },
] as const;

export type TimeSlot = (typeof slots)[number]["id"];
export type Status = "Pending" | "Accepted" | "Rejected";
export type Schedule = { scheduledDate: string; scheduledTimeSlot: TimeSlot };
export type RequestFields = {
  patientName: string;
  phone: string;
  concern: string;
  message?: string;
  preferredDate: string;
  preferredTimeSlot: TimeSlot;
};

export function normalizeTimeSlot(value: unknown): TimeSlot | null {
  if (typeof value !== "string") return null;
  const text = value.toLowerCase().trim().replace(/\./g, "");
  const numbered = /^slot\s*([123])(?=$|[\s:(–-])/.exec(text);
  if (numbered) return slots[Number(numbered[1]) - 1].id;
  const time = text.replace(/\s/g, "");
  if (/^morning\b/.test(text) || /^10(:00)?am(?=$|to|[–-])/.test(time)) return "Morning";
  if (/^afternoon\b/.test(text) || /^2(:00)?pm(?=$|to|[–-])/.test(time)) return "Evening";
  if (/^night\b/.test(text) || /^[58](:00)?pm(?=$|to|[–-])/.test(time)) return "Night";
  if (/^evening\b/.test(text)) {
    return /5(:00)?pm.*8(:00)?pm/.test(time) ? "Night" : "Evening";
  }
  return null;
}

export const clinicZone = "Asia/Kolkata";
export const clinicDate = (now = new Date()) =>
  new Intl.DateTimeFormat("sv-SE", { timeZone: clinicZone }).format(now);

export function midnight(day: string) {
  return new Date(day + "T00:00:00+05:30");
}

export function scheduleError(day: string, slot: string, now = new Date()) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(day)) return "Select a consultation date.";
  const date = midnight(day);
  if (!Number.isFinite(date.getTime()) || clinicDate(date) !== day) return "Enter a valid date.";
  if (day < clinicDate(now)) return "Choose today or a future date.";
  if (new Date(day + "T00:00:00Z").getUTCDay() === 0) return "The clinic is closed on Sundays.";
  const selected = slots.find((s) => s.id === slot);
  if (!selected) return "Choose a consultation time.";
  if (date.getTime() + selected.end * 3600000 <= now.getTime())
    return "This slot has ended. Choose a later time or date.";
  return "";
}

// Store a single national format. Add the country code only for the WhatsApp handoff.
export function nationalPhone(value: string) {
  const digits = value.trim().replace(/[\s()-]/g, "");
  return /^(?:\+?91)?(\d{10})$/.exec(digits)?.[1] ?? "";
}

export type Preference = { preferredDate?: string; preferredTimeSlot?: TimeSlot | null };

export function validRequestedSchedule(request: Preference): Schedule | null {
  const { preferredDate, preferredTimeSlot } = request;
  if (
    !preferredDate ||
    !/^\d{4}-\d{2}-\d{2}$/.test(preferredDate) ||
    !Number.isFinite(+midnight(preferredDate)) ||
    !preferredTimeSlot ||
    !slots.some((s) => s.id === preferredTimeSlot)
  )
    return null;
  return { scheduledDate: preferredDate, scheduledTimeSlot: preferredTimeSlot };
}

export function requestedSchedule(request: Preference, now = new Date()): Schedule | null {
  const { preferredDate, preferredTimeSlot } = request;
  if (!preferredDate || !preferredTimeSlot || scheduleError(preferredDate, preferredTimeSlot, now))
    return null;
  return { scheduledDate: preferredDate, scheduledTimeSlot: preferredTimeSlot };
}

export function validName(name: string) {
  return Boolean(name.trim()) && name.length <= 120 && !/[\p{Cc}\p{Zl}\p{Zp}]/u.test(name);
}

export function requestError(data: RequestFields, now = new Date()) {
  if (!validName(data.patientName)) return "Enter a name of up to 120 characters.";
  if (!nationalPhone(data.phone)) return "Enter a 10-digit Indian number, with or without +91.";
  if (!data.concern.trim() || data.concern.length > 200) return "Select a consultation concern.";
  if ((data.message?.length ?? 0) > 1000) return "Use up to 1,000 characters for your message.";
  if (!slots.some((s) => s.id === data.preferredTimeSlot)) return "Select a preferred time slot.";
  return scheduleError(data.preferredDate, data.preferredTimeSlot, now);
}

export function displayDate(day?: string) {
  if (!day || !/^\d{4}-\d{2}-\d{2}$/.test(day) || !Number.isFinite(+midnight(day))) return "Not set";
  return midnight(day).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric",
    timeZone: clinicZone,
  });
}

export function confirmationFor(
  data: Preference & {
    patientName: string;
    status: Status;
    scheduledDate?: string;
    scheduledTimeSlot?: TimeSlot | null;
    archived?: boolean;
  },
) {
  if (data.archived || data.status !== "Accepted" || !validName(data.patientName)) return null;
  const requested = validRequestedSchedule(data);
  const slot = slots.find((s) => s.id === data.scheduledTimeSlot);
  if (
    !requested ||
    !slot ||
    requested.scheduledDate !== data.scheduledDate ||
    requested.scheduledTimeSlot !== slot.id
  )
    return null;
  return `Hello ${data.patientName.trim()},

Greetings from DERMVERSE!

Your appointment has been successfully confirmed.

Appointment Date: ${displayDate(requested.scheduledDate)}
Appointment Time: ${slot.time}

Kindly arrive 10 minutes before your scheduled appointment.

We look forward to welcoming you.

Team DERMVERSE`;
}

export function rejectionFor(data: {
  patientName: string;
  status: Status;
  preferredDate?: string;
  preferredTimeSlot?: TimeSlot | null;
  concern?: string;
  archived?: boolean;
}) {
  if (data.archived || data.status !== "Rejected" || !validName(data.patientName)) return null;
  const slot = slots.find((s) => s.id === data.preferredTimeSlot);
  const dateText = data.preferredDate ? displayDate(data.preferredDate) : "Not specified";
  const slotText = slot ? slot.time : "Not specified";
  return `Hello ${data.patientName.trim()},

Greetings from DERMVERSE!

Thank you for reaching out to us. Unfortunately, we are unable to accommodate your requested appointment${data.concern ? ` for ${data.concern}` : ""}.

Requested Date: ${dateText}
Requested Time: ${slotText}

Please feel free to book another available slot or reply to this message so we can help you reschedule at your convenience.

Warm regards,
Team DERMVERSE`;
}

export function verifyRevision(expected: number, actual: number) {
  if (expected !== actual) throw new Error("Appointment changed");
}

export function shouldNotify(added: boolean, created: number, started: number, manual: boolean) {
  return added && !manual && created > started;
}
