import test from "node:test";
import assert from "node:assert/strict";
import {
  clinicDate,
  confirmationFor,
  scheduleError,
  normalizeTimeSlot,
  nationalPhone,
  requestedSchedule,
  requestError,
  midnight,
  verifyRevision,
  shouldNotify,
} from "../src/lib/schedule.ts";
import { services } from "../src/data/services.js";

const now = new Date("2026-12-31T18:29:59Z");
const record = {
  createdAt: now,
  patientName: "Synthetic",
  phone: "0000000000",
  concern: "Private",
  preferredDate: "2027-01-01",
  preferredTimeSlot: "Night",
  status: "Accepted",
  scheduledDate: "2027-01-01",
  scheduledTimeSlot: "Night",
};

test("IST midnight crosses calendar month and year", () => {
  assert.equal(clinicDate(now), "2026-12-31");
  assert.equal(clinicDate(new Date(+now + 1000)), "2027-01-01");
  assert.equal(midnight("2027-02-01").toISOString(), "2027-01-31T18:30:00.000Z");
});

test("the requested window becomes the saved schedule and exact draft", () => {
  const schedule = requestedSchedule(record, now);
  assert.deepEqual(schedule, { scheduledDate: "2027-01-01", scheduledTimeSlot: "Night" });
  assert.equal(
    confirmationFor({ ...record, message: "Private notes" }, now),
    `Hello Synthetic,

Greetings from DERMVERSE!

Your appointment has been successfully confirmed.

Appointment Date: 1 Jan 2027
Appointment Time: 5:00 PM – 8:00 PM

Kindly arrive 10 minutes before your scheduled appointment.

We look forward to welcoming you.

Team DERMVERSE`,
  );
});

test("phone normalization applies the Indian country code only once", () => {
  for (const input of ["0000000000", "+91 00000-00000", "910000000000"])
    assert.equal(nationalPhone(input), "0000000000");
  for (const input of ["", "+1 0000000000", "000000000", "+91+910000000000", "0000000000?x"])
    assert.equal(nationalPhone(input), "");
});

test("all three slots expire at their India-time closing boundary", () => {
  for (const [slot, time] of [
    ["Morning", "07:30"],
    ["Evening", "11:30"],
    ["Night", "14:30"],
  ]) {
    const end = new Date("2027-01-01T" + time + ":00Z");
    assert.ok(requestedSchedule({ ...record, preferredTimeSlot: slot }, new Date(+end - 1)));
    assert.equal(requestedSchedule({ ...record, preferredTimeSlot: slot }, end), null);
  }
});

test("legacy, unknown, past, unapproved and archived appointments cannot generate messages", () => {
  for (const override of [
    { preferredDate: undefined },
    { preferredTimeSlot: null },
    { scheduledDate: "2027-01-04" },
    { scheduledTimeSlot: "Morning" },
    { patientName: "Name\nInjected" },
    { scheduledDate: undefined },
    { scheduledTimeSlot: null },
    { scheduledTimeSlot: "Other" },
    { status: "Pending" },
    { status: "Rejected" },
    { archived: true },
    { scheduledDate: "2026-12-30" },
  ]) {
    assert.equal(confirmationFor({ ...record, ...override }, now), null);
  }
});

test("slot mapping preserves legacy labels without guessing", () => {
  for (const [input, value] of [
    ["Slot 1", "Morning"],
    ["Slot 2", "Evening"],
    ["Slot 3", "Night"],
    ["Afternoon", "Evening"],
    ["Evening (5pm - 8pm)", "Night"],
    ["10:00 AM", "Morning"],
    ["Evening", "Evening"],
    ["Slot 10", null],
    ["Slot 22", null],
    ["Slot 1 (10 AM to 1 PM)", "Morning"],
    [null, null],
    ["unknown", null],
  ]) {
    assert.equal(normalizeTimeSlot(input), value);
  }
});

test("reject closed, malformed, elapsed or missing schedules and require both preferences", () => {
  assert.ok(requestError({ ...record, preferredDate: "" }, now));
  assert.ok(requestError({ ...record, preferredTimeSlot: undefined }, now));
  assert.equal(requestedSchedule({ createdAt: now }, now), null);
  assert.equal(requestError(record, now), "");
  for (const day of ["2027-01-03", "2027-02-29", "2026-12-31", "", "2027-1-1"])
    assert.ok(scheduleError(day, "Morning", now));
  assert.ok(scheduleError("2027-01-01", "Morning", new Date("2027-01-01T07:30:00Z")));
  assert.equal(scheduleError("2027-01-01", "Night", new Date("2027-01-01T07:30:00Z")), "");
  assert.ok(requestError({ ...record, message: "x".repeat(1001) }, now));
});

test("reject a concurrent edit", () => {
  verifyRevision(2, 2);
  assert.throws(() => verifyRevision(2, 3));
});

test("ignore initial, repeated, old and manually created alerts", () => {
  assert.equal(shouldNotify(false, 11, 10, false), false);
  assert.equal(shouldNotify(true, 10, 10, false), false);
  assert.equal(shouldNotify(true, 9, 10, false), false);
  assert.equal(shouldNotify(true, 11, 10, true), false);
  assert.equal(shouldNotify(true, 11, 10, false), true);
});

test("treatment catalogue has 63 distinct routable records", () => {
  assert.equal(services.length, 63);
  assert.equal(new Set(services.map((s) => s.slug)).size, 63);
  for (const s of services) {
    assert.match(s.slug, /^[a-z0-9-]+$/);
    assert.ok(["skin", "hair", "laser"].includes(s.category));
    for (const key of [
      "title",
      "subcategory",
      "shortDescription",
      "whatItIs",
      "whoItSuits",
      "whatToExpect",
    ])
      assert.ok(typeof s[key] === "string" && s[key].trim(), s.slug + " " + key);
  }
});
