import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "SA Meal Planner & Cheapest Basket Optimizer — AZ Labs Starter Kit",
  description:
    "Plan pork-free South African weekly meals, compare single-store vs optimal split baskets, and deploy a Twilio/Meta WhatsApp grocery bot with the AZ Labs Grocery Data API.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en-ZA">
      <body className="min-h-screen bg-[#FAF9F6] text-slate-900 antialiased selection:bg-emerald-200/70">
        {children}
      </body>
    </html>
  );
}
