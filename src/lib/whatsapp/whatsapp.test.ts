import { describe, expect, it } from "vitest";
import { buildDemoOptimizeBasket } from "../grocery/demo";
import { aggregateMealIngredients, pickBudgetMeals, SA_MEAL_LIBRARY } from "../meals";
import { buildTwimlReply, formatBasketForWhatsApp, formatWhatsAppHelp } from "./formatter";
import { parseWhatsAppCommand } from "./parser";

describe("SA Meal Library & Ingredient Aggregator", () => {
  it("contains strictly pork-free recipes across the entire library", () => {
    const forbidden = /\b(pork|bacon|ham|gammon|lard|prosciutto|pancetta)\b/i;
    for (const meal of SA_MEAL_LIBRARY) {
      expect(meal.name).not.toMatch(forbidden);
      expect(meal.description).not.toMatch(forbidden);
      for (const ingredient of meal.ingredients) {
        expect(ingredient.query).not.toMatch(forbidden);
        expect(ingredient.label).not.toMatch(forbidden);
      }
    }
  });

  it("deduplicates shared pantry staples while summing per-meal consumables", () => {
    const items = aggregateMealIngredients(["durban-chicken-curry", "spiced-lentil-dahl"]);
    const rice = items.find((item) => item.query === "tastic long grain rice 2kg");
    const tomatoes = items.find((item) => item.query === "tinned chopped tomatoes 400g");

    expect(rice?.quantity).toBe(1);
    expect(tomatoes?.quantity).toBe(2);
    expect(items.length).toBeLessThanOrEqual(15);
  });

  it("picks budget dinners deterministically", () => {
    const meals = pickBudgetMeals(3, "dinner");
    expect(meals).toHaveLength(3);
    expect(meals.every((meal) => meal.category === "dinner")).toBe(true);
  });
});

describe("WhatsApp Command Parser", () => {
  it("parses comma-separated compare commands with area and quantities", () => {
    const parsed = parseWhatsAppCommand("compare 2L milk, brown bread, 2x 18 eggs in Gauteng");
    expect(parsed).toEqual({
      type: "compare",
      area: "gauteng",
      includeDeliveryFees: false,
      items: [
        { query: "2L milk", quantity: 1 },
        { query: "brown bread", quantity: 1 },
        { query: "18 eggs", quantity: 2 },
      ],
    });
  });

  it("parses meal plan requests with delivery flag", () => {
    const parsed = parseWhatsAppCommand("plan 3 budget dinners in Cape Town with delivery");
    expect(parsed).toEqual({
      type: "plan",
      mealCount: 3,
      category: "dinner",
      area: "western-cape",
      includeDeliveryFees: true,
    });
  });

  it("returns help command for greetings or empty text", () => {
    expect(parseWhatsAppCommand("hi")).toEqual({ type: "help" });
    expect(parseWhatsAppCommand("   ")).toEqual({ type: "help" });
  });
});

describe("WhatsApp Basket Formatter & TwiML Builder", () => {
  it("formats optimize-basket output with WhatsApp *bold* and zero Markdown tables", () => {
    const { data } = buildDemoOptimizeBasket(
      [
        { query: "Clover full cream milk 2L", quantity: 1 },
        { query: "Sasko brown bread 700g", quantity: 1 },
        { query: "Extra large eggs 18", quantity: 1 },
      ],
      "western-cape",
      true,
    );

    const text = formatBasketForWhatsApp(data, { demo: true, includeDeliveryFees: true });
    expect(text).toContain("*Best Single-Store Totals:*");
    expect(text).toContain("*Optimal Multi-Store Split:*");
    expect(text).toContain("*Shopping Split:*");
    // No Markdown table pipes or dividers
    expect(text).not.toMatch(/\|.*\|/);
    expect(text).not.toContain("---");
  });

  it("escapes special characters cleanly inside Twilio TwiML XML", () => {
    const twiml = buildTwimlReply("Pick n Pay & Checkers < R100");
    expect(twiml).toContain("<Response><Message>Pick n Pay &amp; Checkers &lt; R100</Message></Response>");
    expect(formatWhatsAppHelp()).toContain("*compare 2L milk, brown bread, 18 eggs*");
  });
});
