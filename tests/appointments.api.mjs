import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";

assert.equal(process.env.FIRESTORE_EMULATOR_HOST, "127.0.0.1:8188");
const booking = {
  id: randomUUID(),
  patientName: "Synthetic API",
  phone: "+91 0000000000",
  concern: "General Consultation",
  preferredDate: "2099-01-05",
  preferredTimeSlot: "Night",
};
async function submit(changes, status) {
  const result = await fetch("http://127.0.0.1:3187/api/appointments", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    redirect: "error",
    body: JSON.stringify({ ...booking, ...changes }),
  });
  assert.equal(result.status, status);
  assert.deepEqual(await result.json(), { received: status === 201 });
  assert.ok(result.headers.get("cache-control")?.split(",").some((token) => token.trim() === "no-store"));
}

for (const invalid of [
  { preferredDate: undefined }, { preferredDate: "" }, { preferredDate: "2099-01-04" },
  { preferredDate: "2099-02-30" }, { preferredDate: "2020-01-06" },
  { preferredTimeSlot: undefined }, { preferredTimeSlot: "" }, { preferredTimeSlot: "Slot 4" },
  { phone: "123" }, { patientName: "" }, { concern: "" }, { concern: "Unknown" },
]) await submit(invalid, 400);
await submit({}, 201);
await submit({}, 409);
console.log("Booking API passed validation, optional message, acknowledgement and duplicate checks");
