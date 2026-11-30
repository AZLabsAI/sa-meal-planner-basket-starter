import MealPlannerApp from "@/components/MealPlannerApp";

export default function HomePage() {
  const apiKeyConfigured = Boolean(process.env.GROCERY_API_KEY?.trim());
  return <MealPlannerApp initialApiKeyConfigured={apiKeyConfigured} />;
}
