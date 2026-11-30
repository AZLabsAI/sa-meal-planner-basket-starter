import {
  AREAS,
  DEFAULT_AREA,
  STORE_META,
  type AreaSlug,
  type BasketItemInput,
  type BasketItemResolution,
  type BasketLineOffer,
  type OptimizeBasketResponse,
  type QuotaHeaders,
  type RetailerLocation,
  type SingleStoreBasketSummary,
  type StoreSlug,
} from "./types";

const DEMO_TIMESTAMP = "2026-11-30T10:15:00.000Z";
const ALL_STORES: StoreSlug[] = ["pnp", "checkers", "shoprite", "woolworths", "makro"];

interface DemoItemPricing {
  keywords: string[];
  matchedName: string;
  size: string;
  prices: Partial<Record<StoreSlug, { price: number; promo?: string; inStock?: boolean }>>;
}

const DEMO_CATALOGUE: DemoItemPricing[] = [
  {
    keywords: ["clover", "milk", "2l"],
    matchedName: "Clover Full Cream Fresh Milk 2L",
    size: "2l",
    prices: {
      pnp: { price: 29.99, promo: "Smart Shopper: R29.99", inStock: true },
      checkers: { price: 34.99, promo: "Xtra Savings: R34.99", inStock: true },
      shoprite: { price: 36.99, inStock: false },
      woolworths: { price: 38.99, inStock: false },
      makro: { price: 33.95, inStock: true },
    },
  },
  {
    keywords: ["sasko", "brown bread", "bread", "700g"],
    matchedName: "Sasko Premium Slices Brown Bread 700g",
    size: "700g",
    prices: {
      pnp: { price: 16.99, inStock: true },
      checkers: { price: 15.99, promo: "Xtra Savings: R15.99", inStock: true },
      shoprite: { price: 15.99, inStock: false },
      woolworths: { price: 18.99, inStock: false },
    },
  },
  {
    keywords: ["eggs", "egg", "18"],
    matchedName: "Nulaid Extra Large Eggs 18-Pack",
    size: "18-pack",
    prices: {
      pnp: { price: 69.99, inStock: true },
      checkers: { price: 49.99, promo: "Xtra Savings: Save R20", inStock: true },
      shoprite: { price: 59.99, inStock: false },
      woolworths: { price: 79.99, inStock: false },
      makro: { price: 62.95, inStock: true },
    },
  },
  {
    keywords: ["chicken", "portions", "1kg"],
    matchedName: "Mixed Chicken Portions 1kg",
    size: "1kg",
    prices: {
      pnp: { price: 64.99, inStock: true },
      checkers: { price: 59.99, promo: "Xtra Savings: R59.99", inStock: true },
      shoprite: { price: 56.99, inStock: false },
      woolworths: { price: 79.99, inStock: false },
      makro: { price: 54.95, inStock: true },
    },
  },
  {
    keywords: ["tastic", "rice", "2kg"],
    matchedName: "Tastic Long Grain Parboiled White Rice 2kg",
    size: "2kg",
    prices: {
      pnp: { price: 44.99, inStock: true },
      checkers: { price: 44.99, inStock: true },
      shoprite: { price: 34.99, promo: "Xtra Savings: R34.99", inStock: false },
      woolworths: { price: 46.99, inStock: false },
      makro: { price: 39.95, inStock: true },
    },
  },
  {
    keywords: ["onions", "onion", "1kg"],
    matchedName: "Fresh Brown Onions 1kg Bag",
    size: "1kg",
    prices: {
      pnp: { price: 22.99, inStock: true },
      checkers: { price: 19.99, inStock: true },
      shoprite: { price: 18.99, inStock: false },
      woolworths: { price: 27.99, inStock: false },
      makro: { price: 21.95, inStock: true },
    },
  },
  {
    keywords: ["fresh tomatoes", "tomatoes 1kg", "tomatoes"],
    matchedName: "Fresh Salad Tomatoes 1kg",
    size: "1kg",
    prices: {
      pnp: { price: 29.99, inStock: true },
      checkers: { price: 26.99, inStock: true },
      shoprite: { price: 24.99, inStock: false },
      woolworths: { price: 34.99, inStock: false },
    },
  },
  {
    keywords: ["curry", "rajah", "raja", "100g"],
    matchedName: "Rajah Mild & Spicy Curry Powder 100g",
    size: "100g",
    prices: {
      pnp: { price: 24.99, inStock: true },
      checkers: { price: 23.99, inStock: true },
      shoprite: { price: 21.99, inStock: false },
      woolworths: { price: 26.99, inStock: false },
      makro: { price: 22.95, inStock: true },
    },
  },
  {
    keywords: ["beef mince", "mince", "500g"],
    matchedName: "Lean Beef Mince 500g",
    size: "500g",
    prices: {
      pnp: { price: 69.99, inStock: true },
      checkers: { price: 64.99, promo: "Xtra Savings: R64.99", inStock: true },
      shoprite: { price: 61.99, inStock: false },
      woolworths: { price: 84.99, inStock: false },
    },
  },
  {
    keywords: ["chutney", "mrs balls", "470g"],
    matchedName: "Mrs Ball's Original Recipe Chutney 470g",
    size: "470g",
    prices: {
      pnp: { price: 41.99, inStock: true },
      checkers: { price: 39.99, inStock: true },
      shoprite: { price: 38.99, inStock: false },
      woolworths: { price: 44.99, inStock: false },
      makro: { price: 36.95, inStock: true },
    },
  },
  {
    keywords: ["iwisa", "maize", "pap", "2.5kg"],
    matchedName: "Iwisa Super Maize Meal 2.5kg",
    size: "2.5kg",
    prices: {
      pnp: { price: 39.99, inStock: true },
      checkers: { price: 37.99, inStock: true },
      shoprite: { price: 34.99, promo: "Xtra Savings: R34.99", inStock: false },
      woolworths: { price: 42.99, inStock: false },
      makro: { price: 35.95, inStock: true },
    },
  },
  {
    keywords: ["boerewors", "beef boerewors", "wors"],
    matchedName: "Traditional Beef Boerewors 500g",
    size: "500g",
    prices: {
      pnp: { price: 69.99, inStock: true },
      checkers: { price: 64.99, promo: "Championship Boerewors", inStock: true },
      shoprite: { price: 59.99, inStock: false },
      woolworths: { price: 84.99, inStock: false },
    },
  },
  {
    keywords: ["chakalaka", "410g"],
    matchedName: "Koo Chakalaka Mild & Spicy 410g",
    size: "410g",
    prices: {
      pnp: { price: 21.99, inStock: true },
      checkers: { price: 19.99, promo: "Buy 2 For R36", inStock: true },
      shoprite: { price: 18.99, inStock: false },
      woolworths: { price: 23.99, inStock: false },
      makro: { price: 19.45, inStock: true },
    },
  },
  {
    keywords: ["lentils", "red lentils"],
    matchedName: "Red Split Lentils 500g",
    size: "500g",
    prices: {
      pnp: { price: 29.99, inStock: true },
      checkers: { price: 27.99, inStock: true },
      shoprite: { price: 26.99, inStock: false },
      woolworths: { price: 32.99, inStock: false },
      makro: { price: 25.95, inStock: true },
    },
  },
  {
    keywords: ["chopped tomatoes", "tinned", "400g"],
    matchedName: "Rhodes Chopped & Peeled Tomatoes 400g",
    size: "400g",
    prices: {
      pnp: { price: 19.99, inStock: true },
      checkers: { price: 18.99, inStock: true },
      shoprite: { price: 17.99, inStock: false },
      woolworths: { price: 21.99, inStock: false },
      makro: { price: 17.45, inStock: true },
    },
  },
  {
    keywords: ["spaghetti", "pasta", "500g"],
    matchedName: "Fatti's & Moni's Spaghetti 500g",
    size: "500g",
    prices: {
      pnp: { price: 19.99, inStock: true },
      checkers: { price: 18.99, promo: "Buy 2 For R35", inStock: true },
      shoprite: { price: 17.99, inStock: false },
      woolworths: { price: 22.99, inStock: false },
      makro: { price: 17.95, inStock: true },
    },
  },
  {
    keywords: ["tuna", "170g"],
    matchedName: "Lucky Star Shredded Tuna in Brine 170g",
    size: "170g",
    prices: {
      pnp: { price: 24.99, inStock: true },
      checkers: { price: 22.99, promo: "Xtra Savings: R22.99", inStock: true },
      shoprite: { price: 21.99, inStock: false },
      woolworths: { price: 27.99, inStock: false },
      makro: { price: 20.95, inStock: true },
    },
  },
  {
    keywords: ["cheese", "cheddar", "400g"],
    matchedName: "Clover Mature Cheddar Cheese 400g",
    size: "400g",
    prices: {
      pnp: { price: 69.99, inStock: true },
      checkers: { price: 64.99, promo: "Xtra Savings: R64.99", inStock: true },
      shoprite: { price: 62.99, inStock: false },
      woolworths: { price: 79.99, inStock: false },
      makro: { price: 63.95, inStock: true },
    },
  },
  {
    keywords: ["pilchards", "lucky star"],
    matchedName: "Lucky Star Pilchards in Tomato Sauce 400g",
    size: "400g",
    prices: {
      pnp: { price: 26.99, inStock: true },
      checkers: { price: 25.99, inStock: true },
      shoprite: { price: 23.99, promo: "Xtra Savings: R23.99", inStock: false },
      woolworths: { price: 28.99, inStock: false },
      makro: { price: 23.45, inStock: true },
    },
  },
  {
    keywords: ["jungle", "oats", "1kg"],
    matchedName: "Jungle Oats The Original Favourite 1kg",
    size: "1kg",
    prices: {
      pnp: { price: 46.99, inStock: true },
      checkers: { price: 46.99, inStock: true },
      shoprite: { price: 46.99, inStock: false },
      woolworths: { price: 48.99, inStock: false },
      makro: { price: 44.95, inStock: true },
    },
  },
  {
    keywords: ["bananas", "banana"],
    matchedName: "Fresh Bananas 1kg",
    size: "1kg",
    prices: {
      pnp: { price: 24.99, inStock: true },
      checkers: { price: 21.99, inStock: true },
      shoprite: { price: 19.99, inStock: false },
      woolworths: { price: 27.99, inStock: false },
    },
  },
  {
    keywords: ["peanut butter", "peanut"],
    matchedName: "Black Cat Smooth Peanut Butter 400g",
    size: "400g",
    prices: {
      pnp: { price: 41.99, inStock: true },
      checkers: { price: 37.99, promo: "Xtra Savings: R37.99", inStock: true },
      shoprite: { price: 36.99, inStock: false },
      woolworths: { price: 44.99, inStock: false },
      makro: { price: 35.95, inStock: true },
    },
  },
  {
    keywords: ["baked beans", "koo baked", "beans"],
    matchedName: "Koo Baked Beans in Tomato Sauce 400g",
    size: "400g",
    prices: {
      pnp: { price: 16.99, inStock: true },
      checkers: { price: 15.99, promo: "Xtra Savings: R15.99", inStock: true },
      shoprite: { price: 15.99, promo: "Xtra Savings: R15.99", inStock: false },
      woolworths: { price: 17.99, inStock: false },
      makro: { price: 16.45, inStock: true },
    },
  },
];

function roundZar(value: number): number {
  return Math.round(value * 100) / 100;
}

function matchDemoItem(query: string): DemoItemPricing {
  const normalized = query.trim().toLowerCase();
  const tokens = normalized.split(/\s+/).filter(Boolean);

  let best: DemoItemPricing | null = null;
  let bestScore = 0;

  for (const item of DEMO_CATALOGUE) {
    const haystack = `${item.matchedName.toLowerCase()} ${item.keywords.join(" ")}`;
    let score = 0;
    for (const kw of item.keywords) {
      if (normalized.includes(kw)) score += 3;
    }
    for (const token of tokens) {
      if (haystack.includes(token)) score += 1;
    }
    if (score > bestScore) {
      bestScore = score;
      best = item;
    }
  }

  if (best) return best;

  // Deterministic realistic fallback for any custom SA grocery item
  const hash = [...normalized].reduce((sum, ch) => sum + ch.charCodeAt(0), 0);
  const base = 24 + (hash % 45);
  return {
    keywords: [normalized],
    matchedName: query.trim(),
    size: "1 unit",
    prices: {
      pnp: { price: roundZar(base + 2.99), inStock: true },
      checkers: { price: roundZar(base + 0.99), promo: "Xtra Savings", inStock: true },
      shoprite: { price: roundZar(base - 1.01), inStock: false },
      woolworths: { price: roundZar(base + 6.99), inStock: false },
      makro: { price: roundZar(base - 0.05), inStock: true },
    },
  };
}

function demoLocations(areaSlug: AreaSlug): Record<string, RetailerLocation> {
  const area = AREAS.find((entry) => entry.slug === areaSlug) ?? AREAS[0];
  const isWc = area.slug === DEFAULT_AREA;
  return {
    pnp: { label: isWc ? "Pick n Pay Claremont (Cape Town)" : `Pick n Pay Claremont (reference for ${area.place})`, exact: isWc, pricing: "store", stock: "store" },
    checkers: { label: isWc ? "Checkers Sixty60 Rondebosch (Cape Town)" : `Checkers Sixty60 Rondebosch (reference for ${area.place})`, exact: isWc, pricing: "store", stock: "store" },
    shoprite: { label: isWc ? "Shoprite Athlone browse store (Cape Town)" : `Shoprite Athlone (reference for ${area.place})`, exact: isWc, pricing: "store", stock: "none" },
    woolworths: { label: `Woolworths ${area.province} pricing zone`, exact: ["western-cape", "gauteng", "kwazulu-natal"].includes(area.slug), pricing: "zone", stock: "none" },
    makro: { label: `Makro online delivery to ${area.place}`, exact: true, pricing: "delivery-area", stock: "delivery" },
  };
}

export function buildDemoOptimizeBasket(
  items: readonly BasketItemInput[],
  area: AreaSlug,
  includeDeliveryFees: boolean,
): { data: OptimizeBasketResponse; quota: QuotaHeaders } {
  const resolvedItems: BasketItemResolution[] = items.map((item) => {
    const matched = matchDemoItem(item.query);
    const offersByStore: Record<string, BasketLineOffer> = {};

    for (const store of ALL_STORES) {
      const storePricing = matched.prices[store];
      if (!storePricing) continue;
      const inStock = Boolean(storePricing.inStock);
      offersByStore[store] = {
        store,
        storeName: STORE_META[store].name,
        productId: `demo-${store}-${item.query.toLowerCase().replace(/[^a-z0-9]+/g, "-")}`,
        name: matched.matchedName,
        unitPriceZar: roundZar(storePricing.price),
        lineTotalZar: roundZar(storePricing.price * item.quantity),
        inStock,
        stockState: inStock ? "in_stock" : "unknown",
        promotions: storePricing.promo ? [storePricing.promo] : [],
        url: `https://azlabs.ai/products/grocery-api`,
      };
    }

    const candidates = Object.values(offersByStore).sort((a, b) => {
      if (a.inStock !== b.inStock) return a.inStock ? -1 : 1;
      return a.lineTotalZar - b.lineTotalZar;
    });

    return {
      query: item.query,
      quantity: item.quantity,
      matchedName: matched.matchedName,
      size: matched.size,
      matchedBy: "name",
      bestOffer: candidates[0] ?? null,
      offersByStore,
    };
  });

  const singleStoreOptions: SingleStoreBasketSummary[] = ALL_STORES.map((store) => {
    let itemsFound = 0;
    let subtotalZar = 0;
    const missingItems: string[] = [];

    for (const item of resolvedItems) {
      const offer = item.offersByStore[store];
      if (offer) {
        itemsFound += 1;
        subtotalZar += offer.lineTotalZar;
      } else {
        missingItems.push(item.query);
      }
    }

    const deliveryFeeZar =
      itemsFound > 0 && includeDeliveryFees ? STORE_META[store].defaultDeliveryFeeZar : 0;

    return {
      store,
      storeName: STORE_META[store].name,
      itemsFound,
      itemsRequested: resolvedItems.length,
      missingItems,
      subtotalZar: roundZar(subtotalZar),
      deliveryFeeZar: roundZar(deliveryFeeZar),
      totalZar: roundZar(subtotalZar + deliveryFeeZar),
    };
  })
    .filter((summary) => summary.itemsFound > 0)
    .sort((a, b) => {
      if (b.itemsFound !== a.itemsFound) return b.itemsFound - a.itemsFound;
      return a.totalZar - b.totalZar;
    });

  const splitLineItems = resolvedItems.map((item) => ({
    query: item.query,
    quantity: item.quantity,
    chosenOffer: item.bestOffer,
  }));

  const storesUsed = [
    ...new Set(
      splitLineItems.map((line) => line.chosenOffer?.store).filter((s): s is string => Boolean(s)),
    ),
  ];

  const splitSubtotal = roundZar(
    splitLineItems.reduce((sum, line) => sum + (line.chosenOffer?.lineTotalZar ?? 0), 0),
  );
  const splitDelivery = roundZar(
    includeDeliveryFees
      ? storesUsed.reduce(
          (sum, store) => sum + (STORE_META[store as StoreSlug]?.defaultDeliveryFeeZar ?? 0),
          0,
        )
      : 0,
  );
  const splitTotal = roundZar(splitSubtotal + splitDelivery);

  const comparableSingleTotals = ALL_STORES.map((store) => {
    let coversAll = true;
    let storeSub = 0;
    for (const item of resolvedItems) {
      if (!item.bestOffer) continue;
      const offer = item.offersByStore[store];
      if (!offer) {
        coversAll = false;
        break;
      }
      storeSub += offer.lineTotalZar;
    }
    if (!coversAll) return null;
    const fee = includeDeliveryFees ? STORE_META[store].defaultDeliveryFeeZar : 0;
    return roundZar(storeSub + fee);
  }).filter((value): value is number => value !== null);

  const bestComparable =
    comparableSingleTotals.length > 0
      ? Math.min(...comparableSingleTotals)
      : (singleStoreOptions[0]?.totalZar ?? splitTotal);

  const savingsVsBestSingleStoreZar = roundZar(Math.max(0, bestComparable - splitTotal));
  const locations = demoLocations(area);

  return {
    data: {
      mode: "live-compute",
      items: resolvedItems,
      singleStoreOptions,
      optimalSplitBasket: {
        itemsFound: splitLineItems.filter((line) => line.chosenOffer !== null).length,
        itemsRequested: resolvedItems.length,
        storesUsed,
        subtotalZar: splitSubtotal,
        deliveryFeesZar: splitDelivery,
        totalZar: splitTotal,
        savingsVsBestSingleStoreZar,
        lineItems: splitLineItems,
      },
      area,
      pricedAt: Object.fromEntries(Object.entries(locations).map(([k, v]) => [k, v.label])),
      locations,
      errors: {},
      fetchedAt: DEMO_TIMESTAMP,
      notices: [
        {
          code: "demo_mode",
          message:
            "Running in Demo Mode with realistic South African snapshot prices. Add GROCERY_API_KEY to optimize live store baskets.",
        },
      ],
    },
    quota: {
      dailyLimit: 50,
      dailyRemaining: 50,
      monthlyRemaining: 1000,
      creditsRefunded: false,
      retryAfter: null,
    },
  };
}
