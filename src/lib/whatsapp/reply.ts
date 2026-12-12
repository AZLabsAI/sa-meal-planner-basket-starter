import { budget } from "../guard";
import { normalizeArea, normalizeBasketItems, optimizeBasket } from "../grocery/client";
import { aggregateMealIngredients, pickBudgetMeals } from "../meals";
import { formatBasketForWhatsApp, formatWhatsAppHelp } from "./formatter";
import { parseWhatsAppCommand } from "./parser";

const spend = budget(10, 40);

export async function reply(text: string, simulate = false, areaOverride?: string) {
  const command = parseWhatsAppCommand(text);
  if (command.type === "help") return formatWhatsAppHelp();
  const area = command.area ?? normalizeArea(areaOverride ?? process.env.WHATSAPP_DEFAULT_AREA);
  const meals = command.type === "plan" ? pickBudgetMeals(command.mealCount, command.category) : [];
  const items = normalizeBasketItems(command.type === "compare" ? command.items :
    aggregateMealIngredients(meals.map((meal) => meal.id)));
  if (!items.length) return "Use 1–15 items, each with a quantity from 1 to 50 and a name up to 80 characters.";
  const apiKey = simulate ? "" : process.env.GROCERY_API_KEY?.trim();
  if (apiKey && !spend(items.length)) return "The basket request budget has been reached.";
  try {
    const result = await optimizeBasket({ area, items, includeDeliveryFees: command.includeDeliveryFees }, { apiKey });
    const output = formatBasketForWhatsApp(result.data, { meals, demo: result.demo });
    return output.length > 1500 ? output.slice(0, 1460) + "\n… Remaining lines omitted." : output;
  } catch {
    return "Grocery prices are unavailable. Please try later.";
  }
}
