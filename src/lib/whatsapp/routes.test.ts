import { createHmac } from "node:crypto";
import { NextRequest } from "next/server";
import { afterEach, expect, it, vi } from "vitest";
import { GET, POST } from "@/app/api/whatsapp/route";
import { POST as simulate } from "@/app/api/whatsapp/simulate/route";
import { POST as optimize } from "@/app/api/optimize-basket/route";
import { buildDemoOptimizeBasket } from "../grocery/demo";
import { basketSummary } from "../grocery/types";
import { formatBasketForWhatsApp } from "./formatter";

const url = "https://starter.example/api/whatsapp";
function request(body: string, headers: Record<string, string> = {}) {
  return new NextRequest(url, { method: "POST", body, headers: { "content-type": "application/json", ...headers } });
}
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});

it("does not accept a default verification token or unsigned messages", async () => {
  vi.stubEnv("WHATSAPP_VERIFY_TOKEN", "");
  const query = "?hub.mode=subscribe&hub.verify_token=demo&hub.challenge=123";
  expect((await GET(new NextRequest(url + query))).status).toBe(403);
  vi.stubEnv("WHATSAPP_VERIFY_TOKEN", "demo");
  expect(await (await GET(new NextRequest(url + query))).text()).toBe("123");
  const fetch = vi.fn();
  vi.stubGlobal("fetch", fetch);
  vi.stubEnv("GROCERY_API_KEY", "fixture");
  vi.stubEnv("GROCERY_STARTER_PASSWORD", "");
  vi.stubEnv("WHATSAPP_APP_SECRET", "fixture");
  expect((await POST(request('{"message":"milk"}'))).status).toBe(403);
  expect((await POST(request("x".repeat(32769)))).status).toBe(413);
  expect((await simulate(request('{"message":"compare milk"}'))).status).toBe(200);
  expect((await optimize(request('{"items":["milk"]}'))).status).toBe(503);
  expect((await optimize(request(JSON.stringify({ items: Array(16).fill("milk") })))).status).toBe(400);
  expect(fetch).not.toHaveBeenCalled();
});

it("verifies Twilio's canonical URL and every form value, escaping and deduplicating TwiML", async () => {
  vi.stubEnv("TWILIO_AUTH_TOKEN", "fixture");
  vi.stubEnv("TWILIO_WEBHOOK_URL", url);
  vi.stubEnv("GROCERY_API_KEY", "");
  const body = "MessageSid=SM1&From=whatsapp%3A%2B27000000000&Body=help";
  const signature = createHmac("sha1", "fixture").update(url + "BodyhelpFromwhatsapp:+27000000000MessageSidSM1").digest("base64");
  const headers = { "content-type": "application/x-www-form-urlencoded", "x-twilio-signature": signature };
  expect((await POST(request(body + "&Extra=x", headers))).status).toBe(403);
  expect((await POST(request(body + "&Body=help", headers))).status).toBe(403);
  expect(await (await POST(request(body, headers))).text()).toContain("<Message>");
  expect(await (await POST(request(body, headers))).text()).toBe("<Response/>");
});

it("verifies the exact Meta bytes before replying to the configured phone once", async () => {
  vi.stubEnv("WHATSAPP_APP_SECRET", "fixture");
  vi.stubEnv("WHATSAPP_ACCESS_TOKEN", "dummy");
  vi.stubEnv("WHATSAPP_PHONE_NUMBER_ID", "12345");
  vi.stubEnv("WHATSAPP_GRAPH_VERSION", "");
  vi.stubEnv("GROCERY_API_KEY", "");
  const fetch = vi.fn(async () => Response.json({}));
  vi.stubGlobal("fetch", fetch);
  const value = { metadata: { phone_number_id: "12345" }, messages: [
    { id: "wamid.1", from: "27000000000", type: "text", text: { body: "help" } },
  ] };
  const body = JSON.stringify({ object: "whatsapp_business_account", entry: [{ changes: [{ field: "messages", value }] }] }, null, 2);
  const headers = { "x-hub-signature-256": "sha256=" + createHmac("sha256", "fixture").update(body).digest("hex") };
  expect((await POST(request(body + " ", headers))).status).toBe(403);
  expect(fetch).not.toHaveBeenCalled();
  expect((await POST(request(body, headers))).status).toBe(200);
  expect((await POST(request(body, headers))).status).toBe(200);
  expect(fetch).toHaveBeenCalledExactlyOnceWith("https://graph.facebook.com/v27.0/12345/messages",
    expect.objectContaining({ redirect: "error", signal: expect.any(AbortSignal) }));
});

it("never invents a custom price or claims savings on partial, demo or conditional baskets", () => {
  const { data } = buildDemoOptimizeBasket([{ query: "unknownthing", quantity: 1 }], "gauteng", true);
  expect(data.items[0].bestOffer).toBeNull();
  data.optimalSplitBasket.savingsVsBestSingleStoreZar = 500;
  data.optimalSplitBasket.verifiedSavingsVsBestSingleStoreZar = 500;
  data.errors = { checkers: "unavailable" };
  expect(basketSummary(data).savings).toBeNull();
  const text = formatBasketForWhatsApp(data);
  expect(text).toContain("Missing: unknownthing");
  expect(text).toContain("Unavailable retailers: checkers");
  expect(text).not.toMatch(/R500|R0.00|best value/i);
});
