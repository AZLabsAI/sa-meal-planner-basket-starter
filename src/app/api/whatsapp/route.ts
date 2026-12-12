import { createHmac } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";
import { budget, readBody, safeEqual } from "@/lib/guard";
import { buildTwimlReply } from "@/lib/whatsapp/formatter";
import { reply } from "@/lib/whatsapp/reply";

export const dynamic = "force-dynamic";
const events = budget(10, 40);
const seen = new Map<string, number>();
const reject = (status = 403) => new NextResponse(null, { status });

export async function GET(request: NextRequest) {
  const query = request.nextUrl.searchParams;
  const challenge = query.get("hub.challenge");
  const token = process.env.WHATSAPP_VERIFY_TOKEN?.trim();
  if (!token || !challenge || query.get("hub.mode") !== "subscribe" ||
    !safeEqual(query.get("hub.verify_token"), token)) return reject();
  return new NextResponse(challenge, { headers: { "Content-Type": "text/plain", "Cache-Control": "no-store" } });
}

function claim(id: string) {
  const now = Date.now();
  for (const [key, expires] of seen) if (expires <= now) seen.delete(key);
  if (seen.has(id)) return "duplicate";
  if (!events()) return "limited";
  seen.set(id, now + 48 * 3600000);
  return "ok";
}

async function twilio(request: NextRequest, bytes: Buffer) {
  const token = process.env.TWILIO_AUTH_TOKEN?.trim();
  const url = process.env.TWILIO_WEBHOOK_URL?.trim();
  if (!token || !url || !/^https:\/\/[^/?#]+\/api\/whatsapp$/.test(url) || request.nextUrl.search) return reject();
  const params = new URLSearchParams(bytes.toString("utf8"));
  // This endpoint accepts single-valued incoming message parameters only.
  if (new Set(params.keys()).size !== params.size) return reject();
  params.sort();
  const signed = url + [...params].map(([key, value]) => key + value).join("");
  const expected = createHmac("sha1", token).update(signed).digest("base64");
  if (!safeEqual(request.headers.get("x-twilio-signature"), expected)) return reject();
  const id = params.get("MessageSid");
  const text = params.get("Body");
  if (!id || !text || text.length > 1200 || !/^whatsapp:\+\d{7,15}$/.test(params.get("From") || "")) return reject(400);
  const state = claim("twilio:" + id);
  if (state === "limited") return reject(429);
  const xml = state === "duplicate" ? "<Response/>" : buildTwimlReply(await reply(text));
  return new NextResponse(xml, { headers: { "Content-Type": "application/xml; charset=utf-8" } });
}

type MetaEvent = { object?: string; entry?: Array<{ changes?: Array<{ field?: string; value?: {
  metadata?: { phone_number_id?: string };
  messages?: Array<{ id?: string; type?: string; from?: string; text?: { body?: string } }>;
} }> }> };

async function meta(request: NextRequest, bytes: Buffer) {
  const secret = process.env.WHATSAPP_APP_SECRET?.trim();
  if (!secret) return reject();
  const expected = "sha256=" + createHmac("sha256", secret).update(bytes).digest("hex");
  if (!safeEqual(request.headers.get("x-hub-signature-256"), expected)) return reject();
  const event: MetaEvent = JSON.parse(bytes.toString("utf8"));
  if (event?.object !== "whatsapp_business_account" || !Array.isArray(event.entry)) return reject(400);
  const token = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const phone = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  const version = process.env.WHATSAPP_GRAPH_VERSION?.trim() || "v27.0";
  const messages = event.entry.flatMap((e) => e.changes ?? [])
    .filter((change) => change.field === "messages" && phone && change.value?.metadata?.phone_number_id === phone)
    .flatMap((change) => change.value?.messages ?? []).filter((m) => m.type === "text");
  if (messages.length > 4) return reject(413);
  for (const { id, from, text } of messages) {
    if (!id || !from || !/^\d{7,15}$/.test(from) || typeof text?.body !== "string" || !text.body || text.body.length > 1200) continue;
    if (!token || !phone || !/^\d+$/.test(phone) || !/^v\d+\.0$/.test(version)) return reject(503);
    const state = claim("meta:" + id);
    if (state === "limited") return reject(429);
    if (state === "duplicate") continue;
    const body = await reply(text.body);
    const response = await fetch("https://graph.facebook.com/" + version + "/" + phone + "/messages", {
      method: "POST", redirect: "error", signal: AbortSignal.timeout(5000),
      headers: { Authorization: "Bearer " + token, "Content-Type": "application/json" },
      body: JSON.stringify({ messaging_product: "whatsapp", to: from, type: "text", text: { body } }),
    });
    if (!response.ok) {
      seen.delete("meta:" + id);
      return reject(502);
    }
  }
  return NextResponse.json({ status: "ok" });
}

export async function POST(request: NextRequest) {
  const type = request.headers.get("content-type")?.split(";")[0].trim();
  if (type !== "application/json" && type !== "application/x-www-form-urlencoded") return reject(415);
  const bytes = await readBody(request, 32768).catch(() => null);
  if (!bytes) return reject(413);
  try {
    return type === "application/json" ? await meta(request, bytes) : await twilio(request, bytes);
  } catch (error) {
    return reject(error instanceof SyntaxError ? 400 : 502);
  }
}
