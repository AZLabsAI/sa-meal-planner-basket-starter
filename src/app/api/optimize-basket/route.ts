import { authorize, denied, readBody } from "@/lib/guard";
import { NextRequest, NextResponse } from "next/server";
import {
  GroceryApiError,
  normalizeArea,
  normalizeBasketItems,
  optimizeBasket,
} from "@/lib/grocery/client";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  let body: {
    items?: Array<string | { query?: string; quantity?: number }>;
    area?: string;
    includeDeliveryFees?: boolean;
  };

  try {
    body = JSON.parse((await readBody(request)).toString("utf8"));
  } catch {
    return NextResponse.json(
      { error: { code: "invalid_json", message: "Request body must be valid JSON." } },
      { status: 400 },
    );
  }

  const items = normalizeBasketItems(Array.isArray(body?.items) ? body.items : []);
  if (items.length === 0 || (body.area !== undefined && (typeof body.area !== "string" || normalizeArea(body.area) !== body.area)) ||
    (body.includeDeliveryFees !== undefined && typeof body.includeDeliveryFees !== "boolean")) {
    return NextResponse.json(
      { error: { code: "empty_basket", message: "Use a valid area and 1–15 items with names up to 80 characters and quantities from 1 to 50." } },
      { status: 400 },
    );
  }

  if (process.env.GROCERY_API_KEY?.trim()) {
    const access = authorize(request.headers.get("x-starter-password"), items.length);
    if (access !== 200) return NextResponse.json(denied(access), { status: access });
  }
  const area = normalizeArea(body.area);
  const includeDeliveryFees = Boolean(body.includeDeliveryFees);

  try {
    const result = await optimizeBasket({ items, area, includeDeliveryFees });
    const headers = new Headers();
    if (result.quota.dailyLimit !== null) headers.set("X-AZL-RateLimit-Limit", String(result.quota.dailyLimit));
    if (result.quota.dailyRemaining !== null) {
      headers.set("X-AZL-RateLimit-Remaining", String(result.quota.dailyRemaining));
    }
    if (result.quota.monthlyRemaining !== null) {
      headers.set("X-AZL-Monthly-Remaining", String(result.quota.monthlyRemaining));
    }
    if (result.quota.creditsRefunded) {
      headers.set("X-AZL-Credits-Refunded", "1");
    }

    return NextResponse.json(result, { headers });
  } catch (error) {
    if (error instanceof GroceryApiError) {
      const headers = new Headers();
      if (error.quota.retryAfter !== null) headers.set("Retry-After", String(error.quota.retryAfter));
      return NextResponse.json(
        { error: { code: error.code, message: error.message }, quota: error.quota },
        { status: error.status, headers },
      );
    }

    return NextResponse.json(
      { error: { code: "network_error", message: "Could not reach the AZ Labs Grocery Data API." } },
      { status: 502 },
    );
  }
}
