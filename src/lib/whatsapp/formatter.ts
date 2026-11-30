import { formatZar, storeDisplayName } from "../grocery/client";
import type { OptimizeBasketResponse } from "../grocery/types";
import type { SouthAfricanMeal } from "../meals";

export function formatWhatsAppHelp(): string {
  return [
    "*SA Grocery Basket Bot* (powered by AZ Labs)",
    "",
    "Send a shopping list or meal plan request:",
    "- *compare 2L milk, brown bread, 18 eggs*",
    "- *compare 2x Tastic rice 2kg, Koo baked beans in Gauteng*",
    "- *plan 3 budget dinners*",
    "- *plan 4 meals with delivery*",
    "",
    "_Prices compared across Pick n Pay, Checkers, Shoprite, Woolworths & Makro in ZAR._",
  ].join("\n");
}

/**
 * Formats an AZ Labs /optimize-basket response for WhatsApp.
 * Uses WhatsApp *bold* / _italic_ bullets and never outputs Markdown tables.
 */
export function formatBasketForWhatsApp(
  response: OptimizeBasketResponse,
  options?: {
    meals?: readonly SouthAfricanMeal[];
    demo?: boolean;
    includeDeliveryFees?: boolean;
  },
): string {
  const lines: string[] = [];

  if (options?.meals && options.meals.length > 0) {
    lines.push(`*${options.meals.length}-Meal SA Budget Plan*`);
    for (const meal of options.meals) {
      lines.push(`- ${meal.name} (${meal.servings} servings)`);
    }
    lines.push("");
  } else {
    lines.push("*SA Cheapest Basket Comparison*");
    lines.push("");
  }

  const topStores = response.singleStoreOptions.slice(0, 3);
  if (topStores.length > 0) {
    lines.push("*Best Single-Store Totals:*");
    topStores.forEach((store, index) => {
      const rank = index === 0 ? "1." : index === 1 ? "2." : "3.";
      const coverage =
        store.itemsFound < store.itemsRequested
          ? ` (${store.itemsFound}/${store.itemsRequested} items)`
          : "";
      const deliveryNote =
        store.deliveryFeeZar > 0 ? ` incl. ${formatZar(store.deliveryFeeZar)} delivery` : "";
      lines.push(`${rank} *${store.storeName}*: ${formatZar(store.totalZar)}${deliveryNote}${coverage}`);
    });
    lines.push("");
  }

  const split = response.optimalSplitBasket;
  lines.push("*Optimal Multi-Store Split:*");
  lines.push(
    `Total: *${formatZar(split.totalZar)}* across ${split.storesUsed.map((slug) => storeDisplayName(slug)).join(" + ")}`,
  );
  if (split.deliveryFeesZar > 0) {
    lines.push(
      `_(Items ${formatZar(split.subtotalZar)} + Delivery ${formatZar(split.deliveryFeesZar)})_`,
    );
  }
  if (split.savingsVsBestSingleStoreZar > 0) {
    lines.push(`*You save ${formatZar(split.savingsVsBestSingleStoreZar)}* vs best single store!`);
  } else {
    lines.push("_Single-store checkout is already your best value here._");
  }

  // Group split items by store
  const byStore = new Map<string, string[]>();
  for (const lineItem of split.lineItems) {
    if (!lineItem.chosenOffer) continue;
    const storeName = lineItem.chosenOffer.storeName || storeDisplayName(lineItem.chosenOffer.store);
    const list = byStore.get(storeName) ?? [];
    const qtyPrefix = lineItem.quantity > 1 ? `${lineItem.quantity}x ` : "";
    list.push(`  - ${qtyPrefix}${lineItem.chosenOffer.name}: ${formatZar(lineItem.chosenOffer.lineTotalZar)}`);
    byStore.set(storeName, list);
  }

  if (byStore.size > 0) {
    lines.push("");
    lines.push("*Shopping Split:*");
    for (const [storeName, storeLines] of byStore.entries()) {
      lines.push(`*${storeName}*`);
      lines.push(...storeLines);
    }
  }

  if (options?.demo) {
    lines.push("");
    lines.push("_Demo prices shown. Add GROCERY_API_KEY for live SA retailer prices._");
  }

  return lines.join("\n");
}

export function escapeXml(text: string): string {
  return text
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&apos;");
}

export function buildTwimlReply(message: string): string {
  return `<?xml version="1.0" encoding="UTF-8"?>\n<Response><Message>${escapeXml(message)}</Message></Response>`;
}
