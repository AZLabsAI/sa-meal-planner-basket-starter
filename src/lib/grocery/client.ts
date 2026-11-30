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
  return (configured || DEFAULT_GROCERY_API_BASE_URL).replace(/\/+$/, "");
}

export function normalizeArea(value: string | null | undefined): AreaSlug {
  const slug = (value ?? "").trim().toLowerCase();
  const matched = AREAS.find((entry) => entry.slug === slug);
  return matched ? matched.slug : DEFAULT_AREA;
}

export function formatZar(amount: number | null | undefined): string {
  if (typeof amount !== "number" || !Number.isFinite(amount)) return "R0.00";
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
  const items: BasketItemInput[] = [];
  for (const raw of rawItems) {
    if (typeof raw === "string") {
      const query = raw.trim();
      if (query) items.push({ query, quantity: 1 });
    } else if (raw && typeof raw.query === "string") {
      const query = raw.query.trim();
      const quantity =
        typeof raw.quantity === "number" && Number.isFinite(raw.quantity)
          ? Math.max(1, Math.min(50, Math.round(raw.quantity)))
          : 1;
      if (query) items.push({ query, quantity });
    }
  }
  return items.slice(0, 15);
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

  return {
    demo: false,
    data: body as OptimizeBasketResponse,
    quota,
  };
}
