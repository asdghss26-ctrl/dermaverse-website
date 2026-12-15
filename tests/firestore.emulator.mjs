import { initializeTestEnvironment, assertFails, assertSucceeds } from "@firebase/rules-unit-testing";
import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { services } from "../src/data/services.js";
import { normalizeTimeSlot } from "../src/lib/schedule.ts";
import {
  doc,
  getDoc,
  setDoc,
  updateDoc,
  deleteDoc,
  serverTimestamp,
  setLogLevel,
  collection,
  getDocs,
  getCountFromServer,
  query,
  limit,
  where,
  orderBy,
  startAfter,
  documentId,
  onSnapshot,
  writeBatch,
} from "firebase/firestore";
setLogLevel("silent");
assert.equal(process.env.FIRESTORE_EMULATOR_HOST, "127.0.0.1:8188");
assert.equal(process.env.GCLOUD_PROJECT, "demo-dermverse");
const email = "doctor@example.invalid";
const config = JSON.parse(readFileSync("firebase.json", "utf8")).firestore;
assert.equal(config.rules, "firestore.rules");
assert.equal(config.indexes, "firestore.indexes.json");
const template = readFileSync(config.rules, "utf8");
assert.ok(template === readFileSync("firebase-review/firestore.rules", "utf8"), "Rules templates differ");
assert.ok(template.includes("REPLACE_WITH_APPROVED_UID") && template.includes("REPLACE_WITH_APPROVED_EMAIL"));
const rules = template
  .replace("REPLACE_WITH_APPROVED_UID", "local-doctor")
  .replace("REPLACE_WITH_APPROVED_EMAIL", email);
const catalogue = rules.split("function validConcern(value) {")[1].split("];")[0];
assert.deepEqual(
  [...catalogue.matchAll(/'([^']+)'/g)].map((match) => match[1]),
  ["General Consultation", ...services.map((s) => s.title)],
);
const indexes = JSON.parse(readFileSync(config.indexes, "utf8"));
assert.deepEqual(indexes, JSON.parse(readFileSync("firebase-review/firestore.indexes.json", "utf8")));
assert.deepEqual(indexes.indexes, [
  {
    collectionGroup: "appointments",
    queryScope: "COLLECTION",
    fields: [
      { fieldPath: "status", order: "ASCENDING" },
      { fieldPath: "createdAt", order: "DESCENDING" },
    ],
  },
]);

const env = await initializeTestEnvironment({
  projectId: "demo-dermverse",
  firestore: { host: "127.0.0.1", port: 8188, rules },
});
try {
  const guest = env.unauthenticatedContext().firestore();
  const member = (uid, verified = true) =>
    env.authenticatedContext(uid, { email, email_verified: verified }).firestore();
  const doctor = member("local-doctor");
  const key = randomUUID();
  const ref = (db, id = key) => doc(db, "appointments", id);
  const day = new Date("2099-01-05T00:00:00+05:30");
  assert.equal(new Date("2099-01-05").getUTCDay(), 1);
  const base = {
    patientName: "Synthetic",
    phone: "0000000000",
    concern: "General Consultation",
    status: "Pending",
    preferredDate: day,
    preferredTimeSlot: "Morning",
    timeSlot: "Morning",
    createdAt: serverTimestamp(),
  };
  const accepted = {
    status: "Accepted",
    scheduledDate: day,
    scheduledTimeSlot: "Morning",
    revision: 1,
    updatedAt: serverTimestamp(),
  };
  const manual = { ...base, ...accepted, manual: true };
  await assertSucceeds(setDoc(ref(guest), { ...base, preferredDate: day }));
  // A pending request is submitted anonymously through the website. Signed-in identities
  // must have explicit doctor privileges to use administrative operations.
  const wrongEmail = env
    .authenticatedContext("local-doctor", { email: "other@example.invalid", email_verified: true })
    .firestore();
  for (const db of [guest, member("other"), member("local-doctor", false), wrongEmail]) {
    await assertFails(getDocs(query(collection(db, "appointments"), limit(1))));
    await assertFails(getCountFromServer(collection(db, "appointments")));
    await assertFails(getDoc(ref(db)));
    await assertFails(updateDoc(ref(db), accepted));
    await assertFails(updateDoc(ref(db), {
      revision: 1, status: "Archived", previousStatus: "Pending", updatedAt: serverTimestamp(),
    }));
    await assertFails(deleteDoc(ref(db)));
    await assertFails(setDoc(ref(db, randomUUID()), manual));
    if (db !== guest) await assertFails(setDoc(ref(db, randomUUID()), base));
  }
  await assertFails(setDoc(ref(guest, "non-uuid"), base));
  await assertFails(setDoc(doc(doctor, "other", key), base));
  await assertFails(setDoc(doc(doctor, "appointments", key, "notes", "entry"), base));
  await assertFails(setDoc(ref(guest), base));
  await assertFails(getDoc(ref(guest)));
  await assertFails(getDoc(ref(member("other"))));
  await assertFails(getDoc(ref(member("local-doctor", false))));
  await assertSucceeds(getDoc(ref(doctor)));
  for (const invalid of [
    manual,
    Object.fromEntries(Object.entries(base).filter(([key]) => key !== "preferredDate")),
    Object.fromEntries(Object.entries(base).filter(([key]) => key !== "preferredTimeSlot")),
    { ...base, preferredTimeSlot: "Night" },
    { ...base, preferredDate: null },
    { ...base, status: "Accepted" },
    { ...base, extra: true },
    { ...base, patientName: "  " },
    { ...base, patientName: "Synthetic\nName" },
    { ...base, concern: "Not in the catalogue" },
    { ...base, message: false },
    { ...base, revision: 1 },
    { ...base, scheduledDate: day },
    { ...base, preferredTimeSlot: "Unknown", timeSlot: "Unknown" },
    { ...base, preferredDate: new Date(+day - 86400000) },
    { ...base, preferredDate: new Date(0) },
    { ...base, preferredDate: new Date("2020-01-06T00:00:00+05:30") },
    { ...base, preferredDate: new Date(+day + 1000) },
    { ...base, createdAt: new Date(0) },
    { ...base, message: "x".repeat(1001) },
    { ...base, phone: "invalid" },
  ])
    await assertFails(setDoc(ref(guest, randomUUID()), invalid));
  await assertSucceeds(setDoc(ref(doctor, randomUUID()), manual));
  await assertFails(
    setDoc(ref(doctor, randomUUID()), {
      ...manual,
      status: "Rejected",
      scheduledDate: null,
      scheduledTimeSlot: null,
    }),
  );
  for (const slot of ["Morning", "Evening", "Night"]) {
    const id = randomUUID();
    await assertSucceeds(
      setDoc(ref(guest, id), {
        ...base,
        timeSlot: slot,
        preferredTimeSlot: slot,
        concern: "Fractional CO₂ Laser",
        message: "Synthetic note",
      }),
    );
    await assertSucceeds(updateDoc(ref(doctor, id), { ...accepted, scheduledTimeSlot: slot }));
    assert.equal((await getDoc(ref(doctor, id))).data().scheduledTimeSlot, slot);
  }
  await assertFails(setDoc(ref(doctor, randomUUID()), { ...manual, scheduledDate: null }));
  await assertFails(updateDoc(ref(guest), accepted));
  for (const mismatch of [
    { scheduledTimeSlot: "Night" },
    { scheduledDate: new Date(+day + 86400000) },
    { scheduledDate: null },
    { preferredTimeSlot: "Evening", scheduledTimeSlot: "Evening" },
  ]) {
    await assertFails(updateDoc(ref(doctor), { ...accepted, ...mismatch }));
  }
  await assertFails(setDoc(ref(doctor, randomUUID()), { ...manual, scheduledTimeSlot: "Night" }));
  await assertSucceeds(updateDoc(ref(doctor), accepted));
  const confirmed = (await getDoc(ref(doctor))).data();
  assert.equal(confirmed.status, "Accepted");
  assert.ok(confirmed.preferredDate.isEqual(confirmed.scheduledDate));
  assert.equal(confirmed.preferredTimeSlot, confirmed.scheduledTimeSlot);
  const rejected = {
    status: "Rejected",
    revision: 1,
    updatedAt: serverTimestamp(),
    scheduledDate: null,
    scheduledTimeSlot: null,
  };
  for (const preference of [null, new Date(0), new Date(+day - 86400000)]) {
    const legacy = randomUUID();
    await env.withSecurityRulesDisabled(async (ctx) => {
      const data = { ...base, patientName: "Synthetic Legacy", preferredDate: preference };
      if (!preference) delete data.preferredDate;
      await setDoc(ref(ctx.firestore(), legacy), data);
    });
    await assertFails(updateDoc(ref(doctor, legacy), accepted));
    await assertSucceeds(updateDoc(ref(doctor, legacy), rejected));
    assert.equal((await getDoc(ref(doctor, legacy))).data().status, "Rejected");
  }
  for (const slot of [
    "Slot 1",
    "Slot 2",
    "Slot 3",
    "Morning",
    "Evening",
    "Night",
    "Slot 1 (10 AM to 1 PM)",
    "Afternoon",
    "Evening (5pm - 8pm)",
    "10:00 AM",
    "2 PM",
    "5pm",
    "Slot 10",
    "Slot 22",
    "Unknown",
  ]) {
    const oldId = "old-" + randomUUID();
    const legacy = { ...base, timeSlot: slot };
    delete legacy.preferredTimeSlot;
    delete legacy.createdAt;
    await env.withSecurityRulesDisabled((ctx) => setDoc(ref(ctx.firestore(), oldId), legacy));
    const canonical = normalizeTimeSlot(slot);
    if (canonical)
      await assertSucceeds(updateDoc(ref(doctor, oldId), { ...accepted, scheduledTimeSlot: canonical }));
    else await assertFails(updateDoc(ref(doctor, oldId), accepted));
    const retained = (await getDoc(ref(doctor, oldId))).data();
    assert.equal(retained.timeSlot, slot);
    assert.equal(retained.createdAt, undefined);
    assert.equal(retained.patientName, base.patientName);
  }
  await assertFails(updateDoc(ref(doctor), accepted));
  await assertFails(updateDoc(ref(doctor), { ...accepted, revision: 2, phone: "1111111111" }));
  await assertSucceeds(
    updateDoc(ref(doctor), {
      revision: 2,
      updatedAt: serverTimestamp(),
      status: "Archived",
      previousStatus: "Accepted",
    }),
  );
  const restore = {
    revision: 3,
    updatedAt: serverTimestamp(),
    status: "Accepted",
    previousStatus: null,
  };
  await assertFails(updateDoc(ref(doctor), { ...restore, status: "Rejected" }));
  await assertFails(updateDoc(ref(doctor), { ...restore, scheduledDate: null }));
  await assertSucceeds(updateDoc(ref(doctor), restore));
  await assertFails(deleteDoc(ref(doctor)));
  for (const change of [
    { patientName: "Edited" },
    { phone: "1111111111" },
    { concern: "Updated" },
    { message: "Edited" },
    { createdAt: new Date(0) },
    { preferredDate: new Date(+day + 86400000) },
    { timeSlot: "Night" },
    { preferredTimeSlot: "Night" },
    { manual: true },
    { updatedAt: new Date(0) },
  ]) {
    await assertFails(updateDoc(ref(doctor), { ...rejected, revision: 4, ...change }));
  }
  await assertFails(
    updateDoc(ref(doctor), {
      status: "Archived",
      previousStatus: "Pending",
      revision: 4,
      updatedAt: serverTimestamp(),
    }),
  );
  const raceId = randomUUID();
  await setDoc(ref(guest, raceId), base);
  const outcomes = await Promise.allSettled([
    updateDoc(ref(doctor, raceId), accepted),
    updateDoc(ref(member("local-doctor"), raceId), rejected),
  ]);
  assert.equal(outcomes.filter((x) => x.status === "fulfilled").length, 1);
  assert.equal(outcomes.filter((x) => x.reason?.code === "permission-denied").length, 1);
  assert.equal((await getDoc(ref(doctor, raceId))).data().revision, 1);

  const records = collection(doctor, "appointments");
  const pending = query(records, where("status", "==", "Pending"));
  const count = async () => (await getCountFromServer(pending)).data().count;
  const before = await count();
  const batch = writeBatch(guest);
  for (let i = 0; i < 32; i++) batch.set(ref(guest, randomUUID()), base);
  await batch.commit();
  assert.equal(await count(), before + 32);
  const ordered = query(pending, orderBy("createdAt", "desc"));
  const first = await getDocs(query(ordered, limit(31)));
  const second = await getDocs(query(ordered, startAfter(first.docs[29]), limit(31)));
  assert.equal(first.size, 31);
  assert.equal(second.docs[0].id, first.docs[30].id);
  assert.ok(!second.docs.some((d) => first.docs.slice(0, 30).some((prev) => prev.id === d.id)));
  await assertSucceeds(
    getDocs(
      query(
        records,
        where("status", "in", ["Pending", "Accepted", "Rejected"]),
        orderBy("createdAt", "desc"),
        limit(31),
      ),
    ),
  );
  await assertSucceeds(
    getDocs(query(records, where("status", "==", "Archived"), orderBy("createdAt", "desc"), limit(31))),
  );
  await assertSucceeds(getDocs(query(records, orderBy("updatedAt", "desc"), limit(1))));
  const directory = await getDocs(query(records, orderBy(documentId()), limit(100)));
  assert.ok(directory.docs.some((d) => !d.data().createdAt));
  const latest = randomUUID();
  await new Promise((resolve, reject) => {
    let started = false;
    const timer = setTimeout(() => {
      stop();
      reject(new Error("Live query timeout"));
    }, 15000);
    const stop = onSnapshot(
      query(records, orderBy("createdAt", "desc"), limit(1)),
      { includeMetadataChanges: true },
      (snap) => {
        if (snap.metadata.fromCache) return;
        if (!started) {
          started = true;
          setDoc(ref(guest, latest), base).catch(reject);
        } else if (snap.docs[0]?.id === latest) {
          clearTimeout(timer);
          stop();
          resolve();
        }
      },
      reject,
    );
  });
  console.log("Catalogue, query, access, legacy, race and live-update checks passed");
  console.log("Firestore emulator checks passed");
  await env.clearFirestore();
} finally {
  await env.cleanup();
}
