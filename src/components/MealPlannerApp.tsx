"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import {
  AlertCircle,
  Check,
  ChefHat,
  ExternalLink,
  Gauge,
  MapPin,
  MessageSquare,
  Plus,
  RefreshCw,
  Send,
  ShoppingBasket,
  Sparkles,
  Split,
  Trash2,
  Truck,
} from "lucide-react";
import { formatZar, storeDisplayName } from "@/lib/grocery/client";
import {
  basketSummary,
  priceEvidence,
  AREAS,
  DEFAULT_AREA,
  STORE_META,
  type AreaSlug,
  type BasketItemInput,
  type ProxyOptimizePayload,
  type StoreSlug,
} from "@/lib/grocery/types";
import { aggregateMealIngredients, MAX_BASKET_ITEMS, SA_MEAL_LIBRARY } from "@/lib/meals";

interface MealPlannerAppProps {
  initialApiKeyConfigured: boolean;
}

const DEFAULT_MEALS = ["durban-chicken-curry", "spiced-lentil-dahl", "oats-banana-breakfast"];

const WHATSAPP_PRESETS = [
  "compare 2L milk, brown bread, 18 eggs",
  "plan 3 budget dinners",
  "compare 2x Tastic rice 2kg, Koo baked beans, Jungle Oats 1kg in Gauteng with delivery",
] as const;

export default function MealPlannerApp({ initialApiKeyConfigured }: MealPlannerAppProps) {
  const [selectedMealIds, setSelectedMealIds] = useState<string[]>(DEFAULT_MEALS);
  const [customItems, setCustomItems] = useState<BasketItemInput[]>([]);
  const [newItemQuery, setNewItemQuery] = useState<string>("");
  const [newItemQty, setNewItemQty] = useState<number>(1);
  const [area, setArea] = useState<AreaSlug>(DEFAULT_AREA);
  const [includeDeliveryFees, setIncludeDeliveryFees] = useState<boolean>(true);
  const [compareR37Flat, setCompareR37Flat] = useState<boolean>(false);

  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<(ProxyOptimizePayload & { withDelivery: boolean }) | null>(null);

  // Built-in WhatsApp webhook simulator state
  const [waInput, setWaInput] = useState<string>(WHATSAPP_PRESETS[0]);
  const [waLoading, setWaLoading] = useState<boolean>(false);
  const [waReply, setWaReply] = useState<string | null>(null);

  const aggregatedItems = useMemo(
    () => aggregateMealIngredients(selectedMealIds, customItems),
    [selectedMealIds, customItems],
  );

  const runOptimize = useCallback(
    async (itemsToPrice: BasketItemInput[], targetArea: AreaSlug, withDelivery: boolean) => {
      if (itemsToPrice.length === 0) {
        setResult(null);
        return;
      }
      setResult(null);
      setLoading(true);
      setError(null);
      try {
        const res = await fetch("/api/optimize-basket", {
          method: "POST",
          headers: { "Content-Type": "application/json", "X-Starter-Password": password },
          body: JSON.stringify({
            items: itemsToPrice,
            area: targetArea,
            includeDeliveryFees: withDelivery,
          }),
        });
        const json = (await res.json()) as ProxyOptimizePayload & {
          error?: { message?: string };
        };
        if (!res.ok) {
          setError(json.error?.message ?? `Optimization failed (${res.status})`);
          return;
        }
        setResult({ ...json, withDelivery });
      } catch {
        setError("Network error while optimizing basket.");
      } finally {
        setLoading(false);
      }
    },
    [password],
  );

  useEffect(() => {
    if (!initialApiKeyConfigured) void runOptimize(aggregatedItems, area, includeDeliveryFees);
    // Run on initial load only; subsequent changes let user click Optimize or toggle delivery/area
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function toggleMeal(mealId: string) {
    setSelectedMealIds((prev) =>
      prev.includes(mealId) ? prev.filter((id) => id !== mealId) : [...prev, mealId],
    );
  }

  function handleAddCustomItem(event: FormEvent) {
    event.preventDefault();
    const cleaned = newItemQuery.trim();
    if (!cleaned || aggregatedItems.length >= MAX_BASKET_ITEMS) return;
    setCustomItems((prev) => [...prev, { query: cleaned, quantity: Math.max(1, newItemQty) }]);
    setNewItemQuery("");
    setNewItemQty(1);
  }

  function removeCustomItem(index: number) {
    setCustomItems((prev) => prev.filter((_, idx) => idx !== index));
  }

  async function runWhatsAppTest(text: string) {
    const trimmed = text.trim();
    if (!trimmed) return;
    setWaInput(trimmed);
    setWaLoading(true);
    try {
      const res = await fetch("/api/whatsapp/simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ message: trimmed, area }),
      });
      const json = (await res.json()) as { reply?: string; error?: { message?: string } };
      setWaReply(json.reply ?? json.error?.message ?? "No reply returned.");
    } catch {
      setWaReply("Could not reach /api/whatsapp/simulate route.");
    } finally {
      setWaLoading(false);
    }
  }

  const isDemoMode = result?.demo ?? !initialApiKeyConfigured;
  const split = result?.data.optimalSplitBasket;
  const summary = result && basketSummary(result.data);

  const splitGroupedByStore = useMemo(() => {
    if (!split) return [];
    const map = new Map<
      string,
      Array<{ query: string; quantity: number; name: string; lineTotalZar: number; promos: string[] }>
    >();
    for (const line of split.lineItems) {
      if (!line.chosenOffer) continue;
      const store = line.chosenOffer.store;
      const list = map.get(store) ?? [];
      list.push({
        query: line.query,
        quantity: line.quantity,
        name: line.chosenOffer.name,
        lineTotalZar: line.chosenOffer.lineTotalZar,
        promos: [priceEvidence(line.chosenOffer, result?.data.locations?.[store]), ...line.chosenOffer.promotions],
      });
      map.set(store, list);
    }
    return [...map.entries()];
  }, [split, result]);

  return (
    <div className="mx-auto flex min-h-screen max-w-6xl flex-col px-4 py-6 sm:px-6 lg:px-8">
      {isDemoMode && (
        <div className="mb-5 flex flex-col gap-2 rounded-2xl border border-amber-200 bg-amber-50/90 px-4 py-3 text-sm text-amber-950 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-2.5">
            <Sparkles className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" />
            <div>
              <span className="font-semibold">Demo Mode active</span> — <code className="rounded bg-amber-100 px-1 py-0.5 text-xs">GROCERY_API_KEY</code> is not set yet. Showing realistic South African basket prices across all 5 retailers.
            </div>
          </div>
          <a
            href="https://azlabs.ai/dashboard"
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-amber-900 px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-amber-800"
          >
            Get Free API Key
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        </div>
      )}

      <header className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
        <div className="space-y-1.5">
          <div className="flex items-center gap-3">
            <img src="/azlabs-logo.png" alt="AZ Labs" width={44} height={44} className="h-11 w-11 shrink-0 rounded-full" />
            <div className="inline-flex items-center gap-2 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
              <ChefHat className="h-3.5 w-3.5" />
              AZ Labs Smart Basket API + WhatsApp Bot Starter
            </div>
          </div>
          <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
            SA Meal Planner &amp; Cheapest Basket
          </h1>
          <p className="max-w-2xl text-sm text-slate-600">
            Pick pork-free South African household meals or custom staples, then rank single-store
            totals against the optimal multi-store split basket — on the web and on WhatsApp.
          </p>
        </div>

        {result && (
          <div className="inline-flex items-center gap-2.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs shadow-2xs">
            <Gauge className="h-4 w-4 text-emerald-600" />
            <div>
              <div className="font-semibold text-slate-900">
                {result.demo
                  ? "Demo quota (1 credit/item live)"
                  : result.quota.dailyRemaining !== null
                    ? `${result.quota.dailyRemaining} requests left today`
                    : "Live API connected"}
              </div>
              <div className="text-[11px] text-slate-500">
                POST /api/v1/grocery/optimize-basket
              </div>
            </div>
          </div>
        )}
      </header>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Left Column: Meal Picker + Shopping List */}
        <div className="space-y-5 lg:col-span-5">
          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                1. Choose Weekly SA Meals
              </h2>
              <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-medium text-emerald-800">
                100% Pork-Free
              </span>
            </div>

            <div className="grid grid-cols-1 gap-2.5">
              {SA_MEAL_LIBRARY.map((meal) => {
                const selected = selectedMealIds.includes(meal.id);
                return (
                  <button
                    key={meal.id}
                    type="button"
                    onClick={() => toggleMeal(meal.id)}
                    className={`group flex flex-col gap-1.5 rounded-xl border p-3 text-left transition ${
                      selected
                        ? "border-emerald-600 bg-emerald-50/60 ring-1 ring-emerald-600/30"
                        : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="text-sm font-semibold text-slate-900">{meal.name}</div>
                        <p className="mt-0.5 text-xs text-slate-600">{meal.description}</p>
                      </div>
                      <span
                        className={`mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-md border ${
                          selected
                            ? "border-emerald-600 bg-emerald-600 text-white"
                            : "border-slate-300 bg-white"
                        }`}
                      >
                        {selected && <Check className="h-3.5 w-3.5" />}
                      </span>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-slate-500">
                      <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-700">
                        {meal.servings} servings · {meal.prepMinutes}m
                      </span>
                      {meal.tags.map((tag) => (
                        <span
                          key={tag}
                          className="rounded bg-white px-1.5 py-0.5 text-slate-600 ring-1 ring-slate-200"
                        >
                          {tag}
                        </span>
                      ))}
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
            <div className="mb-3 flex items-center justify-between">
              <h2 className="text-base font-semibold text-slate-900">
                2. Shopping List ({aggregatedItems.length}/{MAX_BASKET_ITEMS})
              </h2>
              <span className="text-xs text-slate-500">Auto-deduplicated</span>
            </div>

            <form onSubmit={handleAddCustomItem} className="mb-3 flex gap-2">
              <input
                type="text"
                value={newItemQuery}
                onChange={(event) => setNewItemQuery(event.target.value)}
                placeholder="Add custom item (e.g. Sunlight 750ml)..."
                className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-slate-50/50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
              <input
                type="number"
                min={1}
                max={20}
                value={newItemQty}
                onChange={(event) => setNewItemQty(Number(event.target.value) || 1)}
                aria-label="Quantity"
                className="w-14 rounded-xl border border-slate-300 bg-slate-50/50 px-2 py-2 text-center text-xs font-medium text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={aggregatedItems.length >= MAX_BASKET_ITEMS}
                className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
              >
                <Plus className="h-3.5 w-3.5" />
                Add
              </button>
            </form>

            {customItems.length > 0 && (
              <div className="mb-3 space-y-1">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                  Custom additions
                </div>
                {customItems.map((item, idx) => (
                  <div
                    key={`${item.query}-${idx}`}
                    className="flex items-center justify-between rounded-lg bg-emerald-50/60 px-2.5 py-1.5 text-xs text-emerald-950"
                  >
                    <span>
                      {item.quantity}x {item.query}
                    </span>
                    <button
                      type="button"
                      onClick={() => removeCustomItem(idx)}
                      className="text-slate-400 hover:text-rose-600"
                      aria-label={`Remove ${item.query}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}

            <ul className="max-h-56 divide-y divide-slate-100 overflow-y-auto rounded-xl border border-slate-100 bg-slate-50/60 px-3 py-1 text-xs">
              {aggregatedItems.length === 0 ? (
                <li className="py-3 text-center text-slate-400">
                  Pick a meal above or add an item to optimize your basket.
                </li>
              ) : (
                aggregatedItems.map((item) => (
                  <li key={item.query} className="flex items-center justify-between py-2">
                    <span className="font-medium text-slate-800">{item.query}</span>
                    <span className="rounded bg-white px-2 py-0.5 font-semibold text-slate-700 ring-1 ring-slate-200">
                      ×{item.quantity}
                    </span>
                  </li>
                ))
              )}
            </ul>

            <div className="mt-4 space-y-3 border-t border-slate-100 pt-3">
              <div className="relative">
                <MapPin className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <select
                  aria-label="Province"
                  value={area}
                  onChange={(event) => setArea(event.target.value as AreaSlug)}
                  className="w-full rounded-xl border border-slate-300 bg-slate-50/50 py-2 pr-3 pl-9 text-xs font-medium text-slate-800 focus:border-emerald-600 focus:bg-white focus:outline-none"
                >
                  {AREAS.map((entry) => (
                    <option key={entry.slug} value={entry.slug}>
                      {entry.province} ({entry.place})
                    </option>
                  ))}
                </select>
              </div>

              <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs">
                <span className="flex items-center gap-2 font-medium text-slate-700">
                  <Truck className="h-4 w-4 text-emerald-700" />
                  Include retailer delivery fees
                </span>
                <input
                  type="checkbox"
                  checked={includeDeliveryFees}
                  onChange={(event) => setIncludeDeliveryFees(event.target.checked)}
                  className="h-4 w-4 rounded accent-emerald-600"
                />
              </label>

              <label className="flex cursor-pointer items-center justify-between gap-2 rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs">
                <span className="font-medium text-slate-600">
                  Show flat R37/store delivery benchmark
                </span>
                <input
                  type="checkbox"
                  checked={compareR37Flat}
                  onChange={(event) => setCompareR37Flat(event.target.checked)}
                  className="h-4 w-4 rounded accent-emerald-600"
                />
              </label>

              {initialApiKeyConfigured && <label className="block text-sm">Starter password
                <input type="password" autoComplete="off" value={password} onChange={(event) => setPassword(event.target.value)}
                  className="ml-2 rounded border px-2 py-1" />
              </label>}
              {aggregatedItems.length > MAX_BASKET_ITEMS && <p role="alert">Reduce the basket to 15 items. No items have been dropped.</p>}
              <button
                type="button"
                disabled={loading || aggregatedItems.length === 0 || aggregatedItems.length > MAX_BASKET_ITEMS}
                onClick={() => void runOptimize(aggregatedItems, area, includeDeliveryFees)}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white shadow-xs transition hover:bg-emerald-700 disabled:opacity-50"
              >
                {loading ? (
                  <RefreshCw className="h-4 w-4 animate-spin" />
                ) : (
                  <ShoppingBasket className="h-4 w-4" />
                )}
                Optimize Cheapest Basket
              </button>
            </div>
          </section>
        </div>

        {/* Right Column: Optimization Results + WhatsApp Simulator */}
        <div className="space-y-6 lg:col-span-7">
          {error && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {result && split && summary && (
            <>
              <p className="text-sm">{result.demo ? "Sample basket" : "API response"} · {result.data.area ?? "Area unknown"} · {result.data.fetchedAt ?? "Time unknown"} · {result.withDelivery ? "With estimated delivery" : "Delivery excluded"}</p>
              {summary.unavailable.length > 0 && <p role="alert">Unavailable retailers {summary.unavailable.join(", ")}</p>}
              {summary.missing.length > 0 && <p role="alert">Missing items {summary.missing.join(", ")}</p>}
              {/* Hero Split Summary */}
              <section className="overflow-hidden rounded-2xl border border-emerald-200 bg-gradient-to-br from-emerald-950 via-emerald-900 to-slate-900 p-5 text-white shadow-md">
                <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="space-y-1">
                    <div className="inline-flex items-center gap-1.5 rounded-full bg-emerald-400/15 px-2.5 py-0.5 text-xs font-semibold text-emerald-200">
                      <Split className="h-3.5 w-3.5" />
                      {summary.label}
                    </div>
                    <div className="text-3xl font-bold tabular-nums tracking-tight">
                      {split.itemsFound > 0 ? formatZar(split.totalZar) : "Unavailable"}
                    </div>
                    <p className="text-xs text-emerald-100/80">
                      {split.itemsFound}/{split.itemsRequested} items across{" "}
                      {split.storesUsed.map((slug) => storeDisplayName(slug)).join(" + ")}
                      {split.deliveryFeesZar > 0 &&
                        ` · Items ${formatZar(split.subtotalZar)} + Delivery ${formatZar(split.deliveryFeesZar)}`}
                    </p>
                  </div>

                  <div className="rounded-xl bg-white/10 px-4 py-3 text-left ring-1 ring-white/15 sm:text-right">
                    <div className="text-[11px] font-medium uppercase tracking-wider text-emerald-200">
                      Net Savings vs Best Single Store
                    </div>
                    <div className="text-2xl font-bold tabular-nums text-emerald-300">
                      {summary.savings === null || result.demo ? "Unverified" : formatZar(summary.savings)}
                    </div>
                  </div>
                </div>
              </section>

              {/* Single-Store Ranking */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                  <h2 className="text-base font-semibold text-slate-900">
                    Single-Store Basket Ranking
                  </h2>
                  <span className="text-xs text-slate-500">
                    Sorted by coverage, then lowest total ZAR
                  </span>
                </div>

                <div className="space-y-2.5">
                  {result.data.singleStoreOptions.map((option, idx) => {
                    const meta = STORE_META[option.store as StoreSlug];
                    const r37Total = option.subtotalZar + (option.itemsFound > 0 ? 37 : 0);
                    return (
                      <div
                        key={option.store}
                        className={`flex flex-col gap-2 rounded-xl border p-3.5 sm:flex-row sm:items-center sm:justify-between ${
                          idx === 0 && option.priceStatus === "confirmed" && summary.savings !== null
                            ? "border-emerald-300 bg-emerald-50/40"
                            : "border-slate-200 bg-white"
                        }`}
                      >
                        <div className="space-y-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className="text-xs font-bold text-slate-400">#{idx + 1}</span>
                            <span
                              className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold ${
                                meta?.pillClass ?? "border-slate-200 bg-slate-100 text-slate-800"
                              }`}
                            >
                              <span
                                className={`h-2 w-2 rounded-full ${meta?.dotColor ?? "bg-slate-400"}`}
                              />
                              {option.storeName}
                            </span>
                            <span className="text-xs text-slate-500">
                              {option.itemsFound}/{option.itemsRequested} items
                            </span>
                            {idx === 0 && option.priceStatus === "confirmed" && summary.savings !== null && (
                              <span className="rounded-full bg-emerald-600 px-2 py-0.5 text-[10px] font-semibold text-white">
                                Best 1-Stop
                              </span>
                            )}
                          </div>
                          {option.missingItems.length > 0 && (
                            <p className="text-[11px] text-amber-700">
                              Missing: {option.missingItems.join(", ")}
                            </p>
                          )}
                        </div>

                        <div className="text-left sm:text-right">
                          <div className="text-lg font-bold tabular-nums text-slate-900">
                            {option.itemsFound < option.itemsRequested ? "Partial subtotal " : option.priceStatus !== "confirmed" ? "Estimate " : ""}
                            {option.itemsFound ? formatZar(option.totalZar) : "Unavailable"}
                          </div>
                          <div className="text-[11px] tabular-nums text-slate-500">
                            Items {option.itemsFound ? formatZar(option.subtotalZar) : "unavailable"}
                            {option.deliveryFeeZar > 0
                              ? ` + ${formatZar(option.deliveryFeeZar)} delivery`
                              : result.withDelivery
                                ? " · No fee included"
                                : ""}
                          </div>
                          {compareR37Flat && option.itemsFound > 0 && (
                            <div className="text-[11px] font-medium tabular-nums text-emerald-700">
                              At R37 flat delivery: {formatZar(r37Total)}
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </section>

              {/* Split Breakdown by Store */}
              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                <h2 className="mb-3 text-base font-semibold text-slate-900">
                  Split breakdown
                </h2>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                  {splitGroupedByStore.map(([storeSlug, lines]) => {
                    const meta = STORE_META[storeSlug as StoreSlug];
                    const storeSubtotal = lines.reduce((sum, line) => sum + line.lineTotalZar, 0);
                    return (
                      <div
                        key={storeSlug}
                        className="rounded-xl border border-slate-200 bg-slate-50/50 p-3.5"
                      >
                        <div className="mb-2 flex items-center justify-between border-b border-slate-200/80 pb-2">
                          <span className="inline-flex items-center gap-1.5 text-xs font-bold text-slate-900">
                            <span
                              className={`h-2 w-2 rounded-full ${meta?.dotColor ?? "bg-slate-500"}`}
                            />
                            {storeDisplayName(storeSlug)}
                          </span>
                          <span className="text-xs font-bold tabular-nums text-slate-800">
                            {formatZar(storeSubtotal)}
                          </span>
                        </div>
                        <ul className="space-y-1.5 text-xs">
                          {lines.map((line, i) => (
                            <li key={`${line.query}-${i}`} className="flex items-start justify-between gap-2">
                              <div className="min-w-0">
                                <div className="truncate font-medium text-slate-800">
                                  {line.quantity > 1 ? `${line.quantity}x ` : ""}
                                  {line.name}
                                </div>
                                {line.promos[0] && (
                                  <div className="text-[11px] text-amber-700">{line.promos.join(" · ")}</div>
                                )}
                              </div>
                              <span className="shrink-0 font-semibold tabular-nums text-slate-900">
                                {formatZar(line.lineTotalZar)}
                              </span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    );
                  })}
                </div>
              </section>
            </>
          )}

          {/* Built-in WhatsApp Webhook Simulator */}
          <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MessageSquare className="h-4 w-4 text-emerald-600" />
                <h2 className="text-base font-semibold text-slate-900">
                  WhatsApp Bot Preview (<code className="text-xs">/api/whatsapp/simulate</code>)
                </h2>
              </div>
              <span className="text-xs text-slate-500">Sample prices only. No messages sent.</span>
            </div>

            <div className="mb-3 flex flex-wrap gap-1.5">
              {WHATSAPP_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => void runWhatsAppTest(preset)}
                  className="rounded-full bg-slate-100 px-3 py-1 text-xs font-medium text-slate-700 transition hover:bg-emerald-100 hover:text-emerald-900"
                >
                  &ldquo;{preset}&rdquo;
                </button>
              ))}
            </div>

            <form
              onSubmit={(event) => {
                event.preventDefault();
                void runWhatsAppTest(waInput);
              }}
              className="flex gap-2"
            >
              <input
                type="text"
                value={waInput}
                onChange={(event) => setWaInput(event.target.value)}
                placeholder='Try "compare 2L milk, brown bread, 18 eggs" or "plan 3 budget dinners"'
                className="min-w-0 flex-1 rounded-xl border border-slate-300 bg-slate-50/50 px-3 py-2 text-xs text-slate-900 focus:border-emerald-600 focus:bg-white focus:outline-none"
              />
              <button
                type="submit"
                disabled={waLoading}
                className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:opacity-50"
              >
                {waLoading ? (
                  <RefreshCw className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Send className="h-3.5 w-3.5" />
                )}
                Test Bot
              </button>
            </form>

            {waReply && (
              <div className="mt-3 rounded-xl border border-emerald-200 bg-[#E7FFDB] p-3.5 font-mono text-xs whitespace-pre-wrap text-slate-900">
                {waReply}
              </div>
            )}
          </section>
        </div>
      </div>

      <footer className="mt-10 flex flex-col items-center justify-between gap-2 border-t border-slate-200 pt-5 text-xs text-slate-500 sm:flex-row">
        <div className="flex items-center gap-2">
          <img src="/azlabs-logo.png" alt="AZ Labs" width={40} height={40} className="h-10 w-10 shrink-0 rounded-full" />
          <span>
          Powered by the{" "}
          <a
            href="https://azlabs.ai/products/grocery-api"
            target="_blank"
            rel="noopener noreferrer"
            className="font-semibold text-slate-700 underline decoration-slate-300 underline-offset-2 hover:text-emerald-700"
          >
            AZ Labs Grocery Data API
          </a>{" "}
          · Multi-store ZAR basket optimization.
          </span>
        </div>
        <div className="flex items-center gap-3">
          <a href="https://azlabs.ai/dashboard" target="_blank" rel="noopener noreferrer" className="hover:text-slate-800">
            Get API Key
          </a>
          <span>·</span>
          <a
            href="https://github.com/AZLabsAI/sa-meal-planner-basket-starter"
            target="_blank"
            rel="noopener noreferrer"
            className="hover:text-slate-800"
          >
            GitHub Starter
          </a>
        </div>
      </footer>
    </div>
  );
}
