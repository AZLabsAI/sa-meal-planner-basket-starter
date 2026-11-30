import type { BasketItemInput } from "./grocery/types";

export interface MealIngredient {
  /** Search query sent to POST /api/v1/grocery/optimize-basket */
  query: string;
  /** Human-friendly display label */
  label: string;
  quantity: number;
}

export interface SouthAfricanMeal {
  id: string;
  name: string;
  category: "dinner" | "breakfast" | "lunch";
  servings: number;
  prepMinutes: number;
  budgetTier: "Budget" | "Mid-Range";
  tags: string[];
  description: string;
  ingredients: MealIngredient[];
}

/**
 * Curated South African household meal library.
 * All recipes are 100% pork-free for broad South African inclusivity.
 */
export const SA_MEAL_LIBRARY: readonly SouthAfricanMeal[] = [
  {
    id: "durban-chicken-curry",
    name: "Durban Chicken Curry & Rice",
    category: "dinner",
    servings: 4,
    prepMinutes: 45,
    budgetTier: "Budget",
    tags: ["Halaal-friendly", "High Protein", "Family Favourite"],
    description: "Warm spiced chicken curry with tender potatoes and fluffy Tastic long grain rice.",
    ingredients: [
      { query: "chicken portions 1kg", label: "Chicken Portions 1kg", quantity: 1 },
      { query: "tastic long grain rice 2kg", label: "Tastic Long Grain Rice 2kg", quantity: 1 },
      { query: "onions 1kg", label: "Brown Onions 1kg", quantity: 1 },
      { query: "tomatoes 1kg", label: "Fresh Tomatoes 1kg", quantity: 1 },
      { query: "raja curry powder 100g", label: "Rajah Curry Powder 100g", quantity: 1 },
    ],
  },
  {
    id: "cape-beef-bobotie",
    name: "Cape Beef Bobotie & Yellow Rice",
    category: "dinner",
    servings: 4,
    prepMinutes: 50,
    budgetTier: "Mid-Range",
    tags: ["Halaal-friendly", "SA Classic"],
    description: "Spiced beef mince baked under a savoury egg-and-milk custard with Mrs Ball's chutney.",
    ingredients: [
      { query: "beef mince 500g", label: "Lean Beef Mince 500g", quantity: 1 },
      { query: "tastic long grain rice 2kg", label: "Tastic Long Grain Rice 2kg", quantity: 1 },
      { query: "clover full cream milk 2l", label: "Clover Full Cream Milk 2L", quantity: 1 },
      { query: "extra large eggs 18", label: "Extra Large Eggs (18)", quantity: 1 },
      { query: "mrs balls chutney 470g", label: "Mrs Ball's Original Chutney 470g", quantity: 1 },
    ],
  },
  {
    id: "pap-chakalaka-beef-wors",
    name: "Pap, Chakalaka & Beef Boerewors",
    category: "dinner",
    servings: 4,
    prepMinutes: 35,
    budgetTier: "Budget",
    tags: ["Halaal-friendly", "Braai & Weeknight"],
    description: "Traditional stiff maize pap served with mild-or-hot chakalaka and grilled beef boerewors.",
    ingredients: [
      { query: "iwisa maize meal 2.5kg", label: "Iwisa Super Maize Meal 2.5kg", quantity: 1 },
      { query: "beef boerewors 500g", label: "Beef Boerewors 500g", quantity: 1 },
      { query: "koo chakalaka 410g", label: "Koo Chakalaka Mild & Spicy 410g", quantity: 1 },
      { query: "onions 1kg", label: "Brown Onions 1kg", quantity: 1 },
    ],
  },
  {
    id: "spiced-lentil-dahl",
    name: "Spiced Red Lentil Dahl & Rice",
    category: "dinner",
    servings: 4,
    prepMinutes: 30,
    budgetTier: "Budget",
    tags: ["Plant-Based", "Under R25/serving"],
    description: "Creamy red lentil dahl simmered with chopped tomatoes, onions, and fragrant spices.",
    ingredients: [
      { query: "red lentils 500g", label: "Red Split Lentils 500g", quantity: 1 },
      { query: "tastic long grain rice 2kg", label: "Tastic Long Grain Rice 2kg", quantity: 1 },
      { query: "tinned chopped tomatoes 400g", label: "Chopped Tomatoes 400g", quantity: 2 },
      { query: "onions 1kg", label: "Brown Onions 1kg", quantity: 1 },
      { query: "raja curry powder 100g", label: "Rajah Curry Powder 100g", quantity: 1 },
    ],
  },
  {
    id: "creamy-tuna-pasta-bake",
    name: "Creamy Tuna Pasta Bake",
    category: "dinner",
    servings: 4,
    prepMinutes: 35,
    budgetTier: "Budget",
    tags: ["Pescatarian", "Quick Bake"],
    description: "Pantry-friendly pasta bake layered with shredded tuna, milk white sauce, and melted cheddar.",
    ingredients: [
      { query: "spaghetti 500g", label: "Pasta / Spaghetti 500g", quantity: 1 },
      { query: "lucky star tuna 170g", label: "Lucky Star Shredded Tuna 170g", quantity: 2 },
      { query: "clover full cream milk 2l", label: "Clover Full Cream Milk 2L", quantity: 1 },
      { query: "cheddar cheese 400g", label: "Cheddar Cheese 400g", quantity: 1 },
    ],
  },
  {
    id: "pilchards-pap",
    name: "Lucky Star Pilchards & Pap",
    category: "dinner",
    servings: 4,
    prepMinutes: 25,
    budgetTier: "Budget",
    tags: ["Pescatarian", "Ultra Budget"],
    description: "Classic South African weeknight pilchards stewed with sautéed onions and served over hot pap.",
    ingredients: [
      { query: "lucky star pilchards 400g", label: "Lucky Star Pilchards in Tomato 400g", quantity: 2 },
      { query: "iwisa maize meal 2.5kg", label: "Iwisa Super Maize Meal 2.5kg", quantity: 1 },
      { query: "onions 1kg", label: "Brown Onions 1kg", quantity: 1 },
      { query: "tomatoes 1kg", label: "Fresh Tomatoes 1kg", quantity: 1 },
    ],
  },
  {
    id: "oats-banana-breakfast",
    name: "Jungle Oats & Banana Breakfast",
    category: "breakfast",
    servings: 5,
    prepMinutes: 10,
    budgetTier: "Budget",
    tags: ["Vegetarian", "Weekday Fuel"],
    description: "Hearty morning oats cooked with full cream milk, sliced bananas, and a spoon of peanut butter.",
    ingredients: [
      { query: "jungle oats 1kg", label: "Jungle Oats 1kg", quantity: 1 },
      { query: "clover full cream milk 2l", label: "Clover Full Cream Milk 2L", quantity: 1 },
      { query: "bananas 1kg", label: "Fresh Bananas 1kg", quantity: 1 },
      { query: "peanut butter 400g", label: "Smooth Peanut Butter 400g", quantity: 1 },
    ],
  },
  {
    id: "beans-eggs-toast",
    name: "Koo Baked Beans & Eggs on Toast",
    category: "lunch",
    servings: 4,
    prepMinutes: 15,
    budgetTier: "Budget",
    tags: ["Vegetarian", "15-Minute Meal"],
    description: "Toasted Sasko brown bread topped with warm Koo baked beans and fluffy scrambled eggs.",
    ingredients: [
      { query: "sasko brown bread 700g", label: "Sasko Brown Bread 700g", quantity: 1 },
      { query: "koo baked beans 400g", label: "Koo Baked Beans 400g", quantity: 2 },
      { query: "extra large eggs 18", label: "Extra Large Eggs (18)", quantity: 1 },
    ],
  },
];

export const MAX_BASKET_ITEMS = 15;

/**
 * Aggregates ingredients across chosen meals and optional custom shopping items.
 * Deduplicates shared pantry staples (e.g., Tastic rice 2kg, Clover milk 2L)
 * without inflating multi-meal pantry packs unnecessarily, while summing
 * single-meal consumables like tinned tuna or chopped tomatoes.
 */
const MULTI_USE_PANTRY_QUERIES = new Set([
  "tastic long grain rice 2kg",
  "iwisa maize meal 2.5kg",
  "clover full cream milk 2l",
  "extra large eggs 18",
  "onions 1kg",
  "raja curry powder 100g",
  "jungle oats 1kg",
  "mrs balls chutney 470g",
  "peanut butter 400g",
]);

export function aggregateMealIngredients(
  mealIds: readonly string[],
  customItems: readonly BasketItemInput[] = [],
): BasketItemInput[] {
  const byQuery = new Map<string, BasketItemInput>();

  for (const mealId of mealIds) {
    const meal = SA_MEAL_LIBRARY.find((entry) => entry.id === mealId);
    if (!meal) continue;

    for (const ingredient of meal.ingredients) {
      const key = ingredient.query.trim().toLowerCase();
      const existing = byQuery.get(key);
      if (!existing) {
        byQuery.set(key, { query: ingredient.query, quantity: ingredient.quantity });
      } else if (!MULTI_USE_PANTRY_QUERIES.has(key)) {
        existing.quantity = Math.min(50, existing.quantity + ingredient.quantity);
      }
    }
  }

  for (const item of customItems) {
    const query = item.query.trim();
    if (!query) continue;
    const key = query.toLowerCase();
    const qty = Math.max(1, Math.min(50, Math.round(item.quantity || 1)));
    const existing = byQuery.get(key);
    if (existing) {
      existing.quantity = Math.min(50, existing.quantity + qty);
    } else {
      byQuery.set(key, { query, quantity: qty });
    }
  }

  return [...byQuery.values()].slice(0, MAX_BASKET_ITEMS);
}

export function pickBudgetMeals(count: number, category: "dinner" | "all" = "dinner"): SouthAfricanMeal[] {
  const clamped = Math.max(1, Math.min(6, Math.round(count)));
  const pool =
    category === "dinner"
      ? SA_MEAL_LIBRARY.filter((meal) => meal.category === "dinner")
      : [...SA_MEAL_LIBRARY];

  const sorted = [...pool].sort((a, b) => {
    if (a.budgetTier !== b.budgetTier) return a.budgetTier === "Budget" ? -1 : 1;
    return a.prepMinutes - b.prepMinutes;
  });

  return sorted.slice(0, clamped);
}
