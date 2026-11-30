import { AREAS, type AreaSlug, type BasketItemInput } from "../grocery/types";

export type WhatsAppCommand =
  | {
      type: "compare";
      items: BasketItemInput[];
      area?: AreaSlug;
      includeDeliveryFees: boolean;
    }
  | {
      type: "plan";
      mealCount: number;
      category: "dinner" | "all";
      area?: AreaSlug;
      includeDeliveryFees: boolean;
    }
  | {
      type: "help";
    };

const AREA_ALIASES: Array<{ match: RegExp; slug: AreaSlug }> = [
  { match: /\b(cape town|western cape|wc)\b/i, slug: "western-cape" },
  { match: /\b(joburg|johannesburg|pretoria|sandton|gauteng|gp)\b/i, slug: "gauteng" },
  { match: /\b(durban|umhlanga|kwazulu[- ]?natal|kzn)\b/i, slug: "kwazulu-natal" },
  { match: /\b(gqeberha|port elizabeth|eastern cape|ec)\b/i, slug: "eastern-cape" },
  { match: /\b(bloemfontein|free state|fs)\b/i, slug: "free-state" },
  { match: /\b(polokwane|limpopo)\b/i, slug: "limpopo" },
  { match: /\b(mbombela|nelspruit|mpumalanga)\b/i, slug: "mpumalanga" },
  { match: /\b(rustenburg|north west)\b/i, slug: "north-west" },
  { match: /\b(kimberley|northern cape)\b/i, slug: "northern-cape" },
];

function extractArea(text: string): { area?: AreaSlug; cleaned: string } {
  // Check "in <area>" phrase first so we strip it cleanly from shopping lists
  for (const { match, slug } of AREA_ALIASES) {
    const inPattern = new RegExp(`\\bin\\s+${match.source}`, "i");
    if (inPattern.test(text)) {
      return { area: slug, cleaned: text.replace(inPattern, "").trim() };
    }
  }
  for (const entry of AREAS) {
    const slugPattern = new RegExp(`\\bin\\s+${entry.slug}\\b`, "i");
    if (slugPattern.test(text)) {
      return { area: entry.slug, cleaned: text.replace(slugPattern, "").trim() };
    }
  }
  return { cleaned: text };
}

function parseSingleItem(raw: string): BasketItemInput | null {
  const trimmed = raw.trim().replace(/^[-•*]\s*/, "");
  if (!trimmed) return null;

  // Match leading multipliers like "2x Clover milk 2L" or "3 x eggs"
  const multMatch = trimmed.match(/^(\d+)\s*[x×]\s+(.+)$/i);
  if (multMatch) {
    const quantity = Math.max(1, Math.min(50, Number.parseInt(multMatch[1], 10) || 1));
    const query = multMatch[2].trim();
    return query ? { query, quantity } : null;
  }

  return { query: trimmed, quantity: 1 };
}

/**
 * Parses WhatsApp user messages such as:
 * - "compare 2L milk, brown bread, 18 eggs"
 * - "basket 2x Clover milk 2L, Albany bread in Gauteng + delivery"
 * - "plan 3 budget dinners"
 * - "plan 4 meals in KZN with delivery"
 */
export function parseWhatsAppCommand(rawMessage: string): WhatsAppCommand {
  const input = rawMessage.trim();
  if (!input || /^(help|menu|hi|hello|start|\?)$/i.test(input)) {
    return { type: "help" };
  }

  const includeDeliveryFees = /\b(with delivery|\+\s*delivery|delivery|sixty60)\b/i.test(input);
  const withoutDeliveryHint = input
    .replace(/\b(with delivery|\+\s*delivery)\b/gi, "")
    .trim();

  const { area, cleaned } = extractArea(withoutDeliveryHint);

  // Plan command: "plan 3 budget dinners", "plan 5 meals", "meal plan 3"
  const planMatch = cleaned.match(
    /^(?:meal\s*)?plan(?:\s+(\d+))?(?:\s+budget)?(?:\s+(dinners?|meals?|suppers?))?/i,
  );
  if (planMatch) {
    const mealCount = Math.max(1, Math.min(6, Number.parseInt(planMatch[1] ?? "3", 10) || 3));
    const unit = (planMatch[2] ?? "dinner").toLowerCase();
    const category = unit.startsWith("meal") ? "all" : "dinner";
    return {
      type: "plan",
      mealCount,
      category,
      area,
      includeDeliveryFees,
    };
  }

  // Compare / basket command (or comma/newline-separated shopping list)
  const strippedPrefix = cleaned
    .replace(/^(?:compare|basket|price|prices|shop|list)\s*:?\s*/i, "")
    .trim();

  if (!strippedPrefix) {
    return { type: "help" };
  }

  const rawParts = strippedPrefix
    .split(/[\n,;]+/)
    .map((part) => part.trim())
    .filter(Boolean);

  const items = rawParts
    .map(parseSingleItem)
    .filter((item): item is BasketItemInput => item !== null)
    .slice(0, 15);

  if (items.length === 0) {
    return { type: "help" };
  }

  return {
    type: "compare",
    items,
    area,
    includeDeliveryFees,
  };
}
