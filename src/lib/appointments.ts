import {
  Timestamp,
  collection,
  doc,
  documentId,
  getCountFromServer,
  getDocFromServer,
  getDocsFromServer,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  startAfter,
  where,
  type DocumentData,
  type QueryDocumentSnapshot,
  type QuerySnapshot,
} from "firebase/firestore";
import { adminClient } from "./firebase";
import type { Appointment } from "@/data/appointments";
import {
  clinicDate,
  midnight,
  normalizeTimeSlot,
  requestError,
  validRequestedSchedule,
  nationalPhone,
  validName,
  verifyRevision,
  type RequestFields,
  type Status,
} from "./schedule";

export type PageCursor = QueryDocumentSnapshot | null;
export type Filter = "All" | Status | "Archived" | "Directory";
export const pageSize = 30;
const records = () => collection(adminClient().db, "appointments");
const asString = (s: unknown) => (typeof s === "string" ? s : "");
function asDay(value: unknown) {
  if (typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
  if (!(value instanceof Timestamp)) return undefined;
  const day = clinicDate(value.toDate());
  return value.isEqual(Timestamp.fromDate(midnight(day))) ? day : undefined;
}

const asMillis = (v: DocumentData) => (typeof v?.toMillis === "function" ? v.toMillis() : undefined);

function readRecord(id: string, data: DocumentData): Appointment {
  const preferredTimeSlot = normalizeTimeSlot(data.preferredTimeSlot ?? data.timeSlot);
  const scheduledTimeSlot = normalizeTimeSlot(data.scheduledTimeSlot);
  const archived = data.status === "Archived";
  const status = archived ? data.previousStatus : data.status;
  return {
    id,
    archived,
    preferredTimeSlot,
    scheduledTimeSlot,
    patientName: asString(data.patientName),
    phone: asString(data.phone),
    concern: asString(data.concern),
    message: asString(data.message),
    status: status === "Accepted" || status === "Rejected" ? status : "Pending",
    preferredDate: asDay(data.preferredDate),
    scheduledDate: asDay(data.scheduledDate),
    timeSlot: status === "Accepted" ? (scheduledTimeSlot ?? preferredTimeSlot) : preferredTimeSlot,
    createdAt: asMillis(data.createdAt),
    updatedAt: asMillis(data.updatedAt),
    revision: data.revision ?? 0,
  };
}

export function watchPage(
  filter: Filter,
  cursor: PageCursor,
  receive: (items: Appointment[], next: PageCursor) => void,
  fail: (state: "offline" | "denied" | "failed") => void,
) {
  const base =
    filter === "Directory"
      ? query(records(), orderBy(documentId()))
      : query(
          records(),
          filter === "All"
            ? where("status", "in", ["Pending", "Accepted", "Rejected"])
            : where("status", "==", filter),
          orderBy("createdAt", "desc"),
        );
  const page = query(base, ...(cursor ? [startAfter(cursor)] : []), limit(pageSize + 1));
  let serverSeen = false;
  return onSnapshot(
    page,
    { includeMetadataChanges: true },
    (snapshot) => {
      if (snapshot.metadata.hasPendingWrites) return;
      if (snapshot.metadata.fromCache) {
        if (!navigator.onLine || serverSeen) fail("offline");
        return;
      }
      serverSeen = true;
      receive(
        snapshot.docs.slice(0, pageSize).map((d) => readRecord(d.id, d.data())),
        snapshot.size > pageSize ? snapshot.docs[pageSize - 1] : null,
      );
    },
    (e) => fail(e.code === "permission-denied" ? "denied" : "failed"),
  );
}

export function watchIncoming(receive: (id: string, created: number, manual: boolean) => void) {
  return onSnapshot(
    query(records(), orderBy("createdAt", "desc"), limit(1)),
    { includeMetadataChanges: true },
    (snap) => {
      const latest = snap.docs[0];
      if (snap.metadata.fromCache || snap.metadata.hasPendingWrites) return;
      if (!latest) {
        receive("", 0, false);
        return;
      }
      const data = latest.data();
      receive(latest.id, asMillis(data.createdAt) ?? 0, data.manual === true);
    },
    () => console.warn("Appointment alerts unavailable"),
  );
}

export function watchChanges(refresh: () => void) {
  return onSnapshot(
    query(records(), orderBy("updatedAt", "desc"), limit(1)),
    (snapshot) => {
      if (!snapshot.metadata.hasPendingWrites) refresh();
    },
    () => console.warn("Appointment totals refresh unavailable"),
  );
}

export async function appointmentCounts() {
  const [pending, accepted, rejected] = await Promise.all(
    ["Pending", "Accepted", "Rejected"].map(
      async (value) =>
        (await getCountFromServer(query(records(), where("status", "==", value)))).data().count,
    ),
  );
  return { pending, accepted, rejected, total: pending + accepted + rejected };
}

export function watchDetails(id: string, receive: (a: Appointment | null) => void) {
  return onSnapshot(
    doc(records(), id),
    { includeMetadataChanges: true },
    (snap) => {
      if (snap.metadata.hasPendingWrites) return;
      receive(snap.exists() && !snap.metadata.fromCache ? readRecord(snap.id, snap.data()) : null);
    },
    () => receive(null),
  );
}

// Explicit directory searches include documents that predate the createdAt field.
export async function searchDirectory(text: string, filter: Filter, signal: AbortSignal) {
  const hits: Appointment[] = [];
  let cursor: PageCursor = null;
  const needle = text.trim().toLowerCase();
  do {
    signal.throwIfAborted();
    const batch: QuerySnapshot = await getDocsFromServer(
      query(records(), orderBy(documentId()), ...(cursor ? [startAfter(cursor)] : []), limit(100)),
    );
    for (const d of batch.docs) {
      const a = readRecord(d.id, d.data());
      if (
        filter !== "Directory" &&
        (a.archived ? filter !== "Archived" : filter !== "All" && filter !== a.status)
      )
        continue;
      if ([a.patientName, a.phone, a.concern].some((s) => s.toLowerCase().includes(needle))) hits.push(a);
    }
    cursor = batch.size === 100 ? batch.docs[99] : null;
  } while (cursor);
  return hits;
}

// Acceptance, rejections, and resends use only the acknowledged revision, never cached card data.
export async function readDecision(
  id: string,
  revision: number,
  expected: "Accepted" | "Rejected",
) {
  const { auth } = adminClient();
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("Sign in required");
  const snap = await getDocFromServer(doc(records(), id));
  if (!snap.exists() || snap.metadata.hasPendingWrites || uid !== auth.currentUser?.uid)
    throw new Error("Request unavailable");
  const item = readRecord(id, snap.data());
  verifyRevision(revision, item.revision);
  if (item.status !== expected || item.archived) throw new Error("Appointment changed");
  return item;
}

export async function readAccepted(id: string, revision: number) {
  return readDecision(id, revision, "Accepted");
}

export type Change = Status | "Archive" | "Restore";
export async function saveAppointment(
  id: string,
  action: Change,
  existing: Appointment | null,
  manual: RequestFields | null,
) {
  const { db, auth } = adminClient();
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("Sign in required");
  const ref = doc(db, "appointments", id);
  await runTransaction(db, async (tx) => {
    const snap = await tx.get(ref);
    if (uid !== auth.currentUser?.uid || !!existing !== snap.exists())
      throw new Error("Appointment changed");
    const current = snap.data();
    if (existing) {
      verifyRevision(existing.revision, current?.revision ?? 0);
      if ((existing.archived ? "Archived" : existing.status) !== current?.status)
        throw new Error("Appointment changed");
    }
    if (
      existing &&
      ((existing.archived ? action !== "Restore" : action === "Restore") ||
        action === existing.status)
    )
      throw new Error("Invalid transition");

    // Re-read preferences on every transaction retry. A changed request needs a fresh review.
    const request = current ? readRecord(id, current) : manual;
    if (
      !request ||
      (existing &&
        (request.preferredDate !== existing.preferredDate ||
          request.preferredTimeSlot !== existing.preferredTimeSlot ||
          request.patientName !== existing.patientName ||
          request.phone !== existing.phone))
    )
      throw new Error("Appointment changed");
    const schedule = action === "Accepted" ? validRequestedSchedule(request) : null;
    if (
      action === "Accepted" &&
      (!schedule || !nationalPhone(request.phone) || !validName(request.patientName))
    )
      throw new Error("Review request");
    const common = { revision: (existing?.revision ?? 0) + 1, updatedAt: serverTimestamp() };
    const change =
      action === "Archive"
        ? { status: "Archived", previousStatus: existing?.status }
        : action === "Restore"
          ? { status: existing?.status, previousStatus: null }
          : {
              status: action,
              scheduledDate: schedule ? midnight(schedule.scheduledDate) : null,
              scheduledTimeSlot: schedule?.scheduledTimeSlot ?? null,
            };
    if (existing) tx.update(ref, { ...common, ...change });
    else {
      if (!manual || requestError(manual) || action === "Archive" || action === "Restore")
        throw new Error("Invalid request");
      tx.set(ref, {
        ...manual,
        preferredDate: midnight(manual.preferredDate),
        phone: nationalPhone(manual.phone),
        ...common,
        ...change,
        manual: true,
        timeSlot: manual.preferredTimeSlot,
        createdAt: serverTimestamp(),
      });
    }
  });
}
