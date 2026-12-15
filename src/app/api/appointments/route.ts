import { services } from "@/data/services";
import { midnight, nationalPhone, requestError, slots } from "@/lib/schedule";

const concerns = new Set([...services.map((item) => item.title), "General Consultation"]);
const response = (status: number) =>
  Response.json(
    { received: status === 201 },
    {
      status,
      headers: { "Cache-Control": "private, no-store", "X-Robots-Tag": "noindex" },
    },
  );

export async function POST(request: Request) {
  if (request.headers.get("sec-fetch-site") === "cross-site") return response(403);
  if (request.headers.get("content-type")?.split(";")[0] !== "application/json") return response(415);
  if (Number(request.headers.get("content-length")) > 12000) return response(413);
  const reader = request.body?.getReader();
  if (!reader) return response(400);
  let input;
  try {
    const decoder = new TextDecoder("utf-8", { fatal: true });
    let body = "";
    let size = 0;
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.length;
      if (size > 12000) {
        await reader.cancel();
        return response(413);
      }
      body += decoder.decode(value, { stream: true });
    }
    input = JSON.parse(body + decoder.decode());
  } catch {
    return response(400);
  }
  if (
    !input ||
    typeof input !== "object" ||
    typeof input.id !== "string" ||
    !/^[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/.test(input.id) ||
    ![
      input.patientName,
      input.phone,
      input.concern,
      input.preferredDate,
      input.message === undefined ? "" : input.message,
    ].every((v) => typeof v === "string") ||
    !concerns.has(input.concern) ||
    !slots.some((s) => s.id === input.preferredTimeSlot) ||
    requestError(input)
  )
    return response(400);

  const project = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!project || !/^[a-z0-9-]+$/.test(project)) return response(503);
  const emulator = process.env.FIRESTORE_EMULATOR_HOST;
  if (emulator && (project !== "demo-dermverse" || !/^127\.0\.0\.1:\d{1,5}$/.test(emulator)))
    return response(503);
  if (!emulator && project.startsWith("demo-")) return response(503);
  const origin = emulator ? `http://${emulator}` : "https://firestore.googleapis.com";
  const path = `projects/${project}/databases/(default)/documents`;
  const fields = {
    patientName: { stringValue: input.patientName.trim() },
    phone: { stringValue: nationalPhone(input.phone) },
    concern: { stringValue: input.concern },
    preferredTimeSlot: { stringValue: input.preferredTimeSlot },
    timeSlot: { stringValue: input.preferredTimeSlot },
    preferredDate: { timestampValue: midnight(input.preferredDate).toISOString() },
    ...(input.message?.trim() && { message: { stringValue: input.message.trim() } }),
    status: { stringValue: "Pending" },
  };
  try {
    // An unauthenticated commit stays subject to the public create rule.
    const result = await fetch(`${origin}/v1/${path}:commit`, {
      method: "POST",
      cache: "no-store",
      redirect: "error",
      headers: { "Content-Type": "application/json" },
      signal: AbortSignal.timeout(15000),
      body: JSON.stringify({
        writes: [
          {
            update: { name: path + "/appointments/" + input.id, fields },
            currentDocument: { exists: false },
            updateTransforms: [{ fieldPath: "createdAt", setToServerValue: "REQUEST_TIME" }],
          },
        ],
      }),
    });
    if (result.ok && (await result.json()).writeResults?.[0]?.updateTime) return response(201);
    console.warn("Booking acknowledgement unavailable", result.status);
    return response(result.status === 409 ? 409 : 503);
  } catch {
    console.warn("Booking acknowledgement unavailable");
    return response(503);
  }
}
