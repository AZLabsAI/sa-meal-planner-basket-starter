export const AREAS = [
  { slug: "western-cape", province: "Western Cape", place: "Cape Town", suburb: "Claremont" },
  { slug: "gauteng", province: "Gauteng", place: "Johannesburg", suburb: "Sandton" },
  { slug: "kwazulu-natal", province: "KwaZulu-Natal", place: "Durban", suburb: "Umhlanga" },
  { slug: "eastern-cape", province: "Eastern Cape", place: "Gqeberha", suburb: "Walmer" },
  { slug: "free-state", province: "Free State", place: "Bloemfontein", suburb: "Brandwag" },
  { slug: "limpopo", province: "Limpopo", place: "Polokwane", suburb: "Polokwane Central" },
  { slug: "mpumalanga", province: "Mpumalanga", place: "Mbombela", suburb: "Nelspruit" },
  { slug: "north-west", province: "North West", place: "Rustenburg", suburb: "Rustenburg Central" },
  { slug: "northern-cape", province: "Northern Cape", place: "Kimberley", suburb: "Kimberley Central" },
] as const;

export type AreaSlug = (typeof AREAS)[number]["slug"];
export const DEFAULT_AREA: AreaSlug = "western-cape";

export type StoreSlug = "pnp" | "checkers" | "shoprite" | "woolworths" | "makro";

export const STORE_META: Record<
  StoreSlug,
  { name: string; shortName: string; dotColor: string; pillClass: string; defaultDeliveryFeeZar: number }
> = {
  pnp: {
    name: "Pick n Pay",
    shortName: "PnP",
    dotColor: "bg-[#003366]",
    pillClass: "bg-[#003366]/10 text-[#003366] border-[#003366]/20",
    defaultDeliveryFeeZar: 35,
  },
  checkers: {
    name: "Checkers Sixty60",
    shortName: "Checkers",
    dotColor: "bg-[#00A99D]",
    pillClass: "bg-[#00A99D]/10 text-[#007A72] border-[#00A99D]/25",
    defaultDeliveryFeeZar: 35,
  },
  shoprite: {
    name: "Shoprite",
    shortName: "Shoprite",
    dotColor: "bg-[#D91E2A]",
    pillClass: "bg-[#D91E2A]/10 text-[#B51722] border-[#D91E2A]/20",
    defaultDeliveryFeeZar: 0,
  },
  woolworths: {
    name: "Woolworths",
    shortName: "Woolworths",
    dotColor: "bg-neutral-900",
    pillClass: "bg-neutral-900/8 text-neutral-900 border-neutral-900/20",
    defaultDeliveryFeeZar: 50,
  },
  makro: {
    name: "Makro",
    shortName: "Makro",
    dotColor: "bg-[#0052A5]",
    pillClass: "bg-[#0052A5]/10 text-[#0052A5] border-[#0052A5]/20",
    defaultDeliveryFeeZar: 90,
  },
};

export interface BasketItemInput {
  query: string;
  quantity: number;
}

export interface PriceEvidence {
  sourceKind?: "catalogue" | "promotion" | "observation" | "sample" | "unknown";
  observedAt?: string | null;
  fetchedAt?: string;
  cacheStatus?: "miss" | "cached" | "stale" | "unknown";
  cacheAgeSeconds?: number | null;
  priceLocation?: string;
  locationStatus?: "exact" | "reference" | "unsupported";
  offerTerms?: {
    requiresMembership?: boolean;
    minimumQuantity?: number;
    bundlePrice?: number;
    conditions?: string[];
    validFrom?: string;
    validTo?: string;
  };
}

export function priceEvidence(o: PriceEvidence, location?: RetailerLocation) {
  const terms = o.offerTerms;
  return [o.sourceKind ?? "Source unknown", o.observedAt && "Observed " + o.observedAt,
    o.fetchedAt && "Fetched " + o.fetchedAt, o.cacheStatus && "Cache " + o.cacheStatus,
    o.cacheAgeSeconds != null && o.cacheAgeSeconds + "s",
    o.priceLocation ?? location?.label, o.locationStatus ?? (location ? location.exact ? "exact" : "reference" : "location unknown"),
    terms?.requiresMembership && "Membership required", terms?.minimumQuantity && "Minimum " + terms.minimumQuantity,
    terms?.bundlePrice != null && "Bundle R" + terms.bundlePrice,
    terms?.validFrom && "From " + terms.validFrom, terms?.validTo && "Until " + terms.validTo,
    ...(terms?.conditions ?? [])].filter(Boolean).join(" · ");
}

export interface BasketLineOffer extends PriceEvidence {
  priceStatus?: "confirmed" | "conditional";
  memberPrice?: number | null;
  store: string;
  storeName: string;
  productId: string;
  name: string;
  unitPriceZar: number;
  lineTotalZar: number;
  inStock: boolean;
  stockState?: "in_stock" | "out_of_stock" | "unknown";
  promotions: string[];
  url?: string | null;
  retailerUrl?: string;
  barcodes?: string[];
}

export interface BasketItemResolution {
  query: string;
  quantity: number;
  matchedName: string | null;
  size: string | null;
  matchedBy?: "barcode" | "name";
  barcodes?: string[];
  bestOffer: BasketLineOffer | null;
  offersByStore: Record<string, BasketLineOffer>;
}

export interface SingleStoreBasketSummary {
  priceStatus?: "confirmed" | "conditional" | "incomplete";
  store: string;
  storeName: string;
  itemsFound: number;
  itemsRequested: number;
  missingItems: string[];
  subtotalZar: number;
  deliveryFeeZar: number;
  totalZar: number;
}

export interface OptimalSplitBasketSummary {
  priceStatus?: SingleStoreBasketSummary["priceStatus"];
  verifiedSavingsVsBestSingleStoreZar?: number | null;
  itemsFound: number;
  itemsRequested: number;
  storesUsed: string[];
  subtotalZar: number;
  deliveryFeesZar: number;
  totalZar: number;
  savingsVsBestSingleStoreZar: number;
  lineItems: Array<{
    query: string;
    quantity: number;
    chosenOffer: BasketLineOffer | null;
  }>;
}

export interface ApiNotice {
  code: string;
  message: string;
  requiredPlan?: string;
}

export interface RetailerLocation {
  label: string;
  exact: boolean;
  pricing: string;
  stock: string;
}

export interface OptimizeBasketRequest {
  items: Array<string | BasketItemInput>;
  area?: AreaSlug;
  include?: "barcodes";
  includeDeliveryFees?: boolean;
}

export interface OptimizeBasketResponse {
  mode: "live-compute" | "byo-payload" | "demo";
  items: BasketItemResolution[];
  singleStoreOptions: SingleStoreBasketSummary[];
  optimalSplitBasket: OptimalSplitBasketSummary;
  area?: AreaSlug | string;
  pricedAt?: Record<string, string>;
  locations?: Record<string, RetailerLocation>;
  errors: Record<string, string>;
  fetchedAt?: string;
  notices?: ApiNotice[];
}

export function basketSummary(data: OptimizeBasketResponse) {
  const split = data.optimalSplitBasket;
  const unavailable = Object.keys(data.errors);
  const missing = split.lineItems.filter((item) => !item.chosenOffer).map((item) => item.query);
  const complete = split.itemsRequested > 0 && split.itemsFound === split.itemsRequested &&
    split.lineItems.length === split.itemsRequested && !missing.length;
  const confirmed = complete && split.priceStatus === "confirmed" && split.lineItems.every(({ chosenOffer: o }) =>
    o?.priceStatus === "confirmed" && o.stockState === "in_stock" && o.cacheStatus !== "stale" &&
    o.sourceKind === "catalogue" && o.locationStatus !== "reference" && o.locationStatus !== "unsupported" &&
    !o.offerTerms?.requiresMembership && !o.offerTerms?.conditions?.length && o.offerTerms?.bundlePrice == null &&
    (o.offerTerms?.minimumQuantity ?? 1) === 1);
  const baseline = data.singleStoreOptions.some((s) => s.priceStatus === "confirmed" &&
    s.itemsFound === split.itemsRequested && s.itemsRequested === split.itemsRequested && !s.missingItems.length);
  const saving = split.verifiedSavingsVsBestSingleStoreZar;
  return {
    missing, unavailable,
    label: !split.itemsFound ? "Prices unavailable" : !complete ? "Partial subtotal" :
      unavailable.length ? "Partial retailer coverage" : confirmed ? "Confirmed basket" : "Conditional estimate",
    savings: confirmed && baseline && !unavailable.length && typeof saving === "number" && saving >= 0 ? saving : null,
  };
}

export interface QuotaHeaders {
  dailyLimit: number | null;
  dailyRemaining: number | null;
  monthlyRemaining: number | null;
  creditsRefunded: boolean;
  retryAfter: number | null;
}

export interface ProxyOptimizePayload {
  demo: boolean;
  data: OptimizeBasketResponse;
  quota: QuotaHeaders;
}
