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
    body = (await request.json()) as typeof body;
  } catch {
    return NextResponse.json(
      { error: { code: "invalid_json", message: "Request body must be valid JSON." } },
      { status: 400 },
    );
  }

  const items = normalizeBasketItems(Array.isArray(body?.items) ? body.items : []);
  if (items.length === 0) {
    return NextResponse.json(
      { error: { code: "empty_basket", message: "Select at least one meal or add a grocery item." } },
      { status: 400 },
    );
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
