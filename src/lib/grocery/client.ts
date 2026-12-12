import { buildDemoOptimizeBasket } from "./demo";
import {
  AREAS,
  DEFAULT_AREA,
  STORE_META,
  type AreaSlug,
  type BasketItemInput,
  type OptimizeBasketResponse,
  type ProxyOptimizePayload,
  type QuotaHeaders,
  type StoreSlug,
} from "./types";

export const DEFAULT_GROCERY_API_BASE_URL = "https://azlabs.ai/api/v1/grocery";

export function getApiBaseUrl(): string {
  const configured = process.env.GROCERY_API_BASE_URL?.trim();
  const base = (configured || DEFAULT_GROCERY_API_BASE_URL).replace(/\/+$/, "");
  if (new URL(base).protocol !== "https:") throw new Error("HTTPS required");
  return base;
}

export function normalizeArea(value: string | null | undefined): AreaSlug {
  const slug = (value ?? "").trim().toLowerCase();
  const matched = AREAS.find((entry) => entry.slug === slug);
  return matched ? matched.slug : DEFAULT_AREA;
}

export function formatZar(amount: number | null | undefined): string {
  if (typeof amount !== "number" || !Number.isFinite(amount)) return "Unavailable";
  return `R${amount.toFixed(2)}`;
}

export function storeDisplayName(slug: string, fallback?: string): string {
  return STORE_META[slug as StoreSlug]?.name ?? fallback ?? slug;
}

function parseOptionalInt(value: string | null): number | null {
  if (!value) return null;
  const parsed = Number.parseInt(value, 10);
  return Number.isFinite(parsed) ? parsed : null;
}

export function extractQuotaHeaders(headers: Headers): QuotaHeaders {
  return {
    dailyLimit: parseOptionalInt(headers.get("X-AZL-RateLimit-Limit")),
    dailyRemaining: parseOptionalInt(headers.get("X-AZL-RateLimit-Remaining")),
    monthlyRemaining: parseOptionalInt(headers.get("X-AZL-Monthly-Remaining")),
    creditsRefunded: headers.get("X-AZL-Credits-Refunded") === "1",
    retryAfter: parseOptionalInt(headers.get("Retry-After")),
  };
}

export function normalizeBasketItems(
  rawItems: readonly (string | { query?: string; quantity?: number })[],
): BasketItemInput[] {
  if (rawItems.length > 15) return [];
  const items: BasketItemInput[] = [];
  for (const raw of rawItems) {
    const query = typeof raw === "string" ? raw.trim() : typeof raw?.query === "string" ? raw.query.trim() : "";
    const quantity = typeof raw === "string" || raw?.quantity === undefined ? 1 : raw.quantity;
    if (!query || query.length > 80 || !Number.isInteger(quantity) || quantity < 1 || quantity > 50) return [];
    items.push({ query, quantity });
  }
  return items;
}

export class GroceryApiError extends Error {
  status: number;
  code: string;
  quota: QuotaHeaders;

  constructor(message: string, status: number, code: string, quota: QuotaHeaders) {
    super(message);
    this.name = "GroceryApiError";
    this.status = status;
    this.code = code;
    this.quota = quota;
  }
}

export async function optimizeBasket(
  params: {
    items: readonly BasketItemInput[];
    area?: AreaSlug;
    includeDeliveryFees?: boolean;
  },
  options?: { apiKey?: string; fetchImpl?: typeof fetch },
): Promise<ProxyOptimizePayload> {
  const area = normalizeArea(params.area);
  const includeDeliveryFees = Boolean(params.includeDeliveryFees);
  const apiKey = (options?.apiKey ?? process.env.GROCERY_API_KEY)?.trim();

  if (!apiKey) {
    const demo = buildDemoOptimizeBasket(params.items, area, includeDeliveryFees);
    return {
      demo: true,
      data: demo.data,
      quota: demo.quota,
    };
  }

  const fetchImpl = options?.fetchImpl ?? fetch;
  const response = await fetchImpl(`${getApiBaseUrl()}/optimize-basket`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: JSON.stringify({
      items: params.items,
      area,
      includeDeliveryFees,
    }),
    signal: AbortSignal.timeout(8000),
    redirect: "error",
    cache: "no-store",
  });

  const quota = extractQuotaHeaders(response.headers);
  const body = (await response.json().catch(() => null)) as
    | OptimizeBasketResponse
    | { error?: { code?: string; message?: string } }
    | null;

  if (!response.ok) {
    const errObj = body && "error" in body ? body.error : undefined;
    throw new GroceryApiError(
      errObj?.message ?? `AZ Labs Grocery API returned HTTP ${response.status}.`,
      response.status,
      errObj?.code ?? "upstream_error",
      quota,
    );
  }

  if (!body || !("optimalSplitBasket" in body) || !Array.isArray(body.optimalSplitBasket?.lineItems)
    || !Array.isArray(body.singleStoreOptions) || !body.errors || body.optimalSplitBasket.itemsRequested !== params.items.length) {
    throw new Error("Invalid basket response");
  }
  return {
    demo: false,
    data: body,
    quota,
  };
}
