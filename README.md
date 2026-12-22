<p>
  <a href="https://azlabs.ai/products/grocery-api">
    <img src="https://azlabs.ai/brand/cobalt/symbol-round-512.png" alt="AZ Labs" width="96" height="96" />
  </a>
</p>

# SA Meal Planner & Cheapest Basket Starter (+ WhatsApp Bot)

A cloneable **Next.js App Router + TypeScript + Tailwind CSS** starter kit combining a **South African Meal Planner**, **Multi-Store Basket Optimizer**, and a signed **WhatsApp Webhook** (supporting both **Twilio WhatsApp** and **Meta WhatsApp Cloud API**) powered by the **[AZ Labs Grocery Data API](https://azlabs.ai/products/grocery-api)** (`POST /api/v1/grocery/optimize-basket`).

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FAZLabsAI%2Fsa-meal-planner-basket-starter&env=GROCERY_API_KEY%2CGROCERY_STARTER_PASSWORD&envDescription=Free+API+key+from+AZ+Labs+Dashboard+%28https%3A%2F%2Fazlabs.ai%2Fdashboard%29&envLink=https%3A%2F%2Fazlabs.ai%2Fdashboard&project-name=sa-meal-planner-basket&repository-name=sa-meal-planner-basket)

> **Zero-config Demo Mode:** Leave `GROCERY_API_KEY` blank to preview the meal planner, split-basket optimizer, and WhatsApp bot simulator immediately with realistic South African prices.

---

## Features

- **Pork-Free South African Meal Library** — Curated budget-friendly SA recipes (Durban Chicken Curry & Rice, Cape Beef Bobotie, Pap & Chakalaka with Beef Boerewors, Spiced Red Lentil Dahl, Creamy Tuna Pasta Bake, Lucky Star Pilchards & Pap, Jungle Oats & Banana Breakfast, Koo Baked Beans & Eggs on Toast) with smart pantry deduplication.
- **Single-Store vs Optimal Split Basket (`POST /api/optimize-basket`)** — Calls `POST https://azlabs.ai/api/v1/grocery/optimize-basket` to rank Pick n Pay, Checkers Sixty60, Shoprite, Woolworths, and Makro single-store totals (with delivery fee comparison including R37 flat benchmark option) against the optimal multi-store split basket and net ZAR savings.
- **Dual-Provider WhatsApp Webhook (`/api/whatsapp`)**:
  - **Twilio WhatsApp:** Accepts `application/x-www-form-urlencoded` and replies with XML-escaped TwiML `<Response><Message>...</Message></Response>`.
  - **Meta WhatsApp Cloud API:** Handles `GET` `hub.verify_token` challenge + `POST` webhook events and sends replies via Meta Graph API when `WHATSAPP_ACCESS_TOKEN` & `WHATSAPP_PHONE_NUMBER_ID` are set.
  - **Commands:** `"compare 2L milk, brown bread, 18 eggs"`, `"compare 2x Tastic rice 2kg, Koo baked beans in Gauteng with delivery"`, `"plan 3 budget dinners"`.
  - Crisp WhatsApp formatting using `*bold*` and bullet lists (**no Markdown tables**).
- **Built-in Web WhatsApp Simulator** — Test WhatsApp commands directly in your browser before connecting Twilio or Meta.

---

## Quick Start

```bash
git clone https://github.com/AZLabsAI/sa-meal-planner-basket-starter.git
cd sa-meal-planner-basket-starter
npm install
cp .env.example .env.local
# Add GROCERY_API_KEY from https://azlabs.ai/dashboard (optional for Demo Mode)
npm run dev
```

Verify types, unit tests, and production build:

```bash
npm run typecheck
npm test
npm run build
```

---

## Connecting WhatsApp

### Option A: Twilio WhatsApp Sandbox

1. Configure `TWILIO_AUTH_TOKEN` and `TWILIO_WEBHOOK_URL` on the server. Use the exact HTTPS callback below without query parameters. Incoming requests must carry a valid [Twilio signature](https://www.twilio.com/docs/usage/security) and a unique MessageSid.
2. In the Twilio Console → **Messaging → Try it out → Send a WhatsApp message → Sandbox settings**, set **"When a message comes in"** to:
   `https://<your-vercel-app>.vercel.app/api/whatsapp` (`HTTP POST`).
3. Send `compare 2L milk, brown bread, 18 eggs` or `plan 3 budget dinners`.

### Option B: Meta WhatsApp Cloud API

1. Set a private `WHATSAPP_VERIFY_TOKEN`, `WHATSAPP_APP_SECRET`, `WHATSAPP_ACCESS_TOKEN`, and `WHATSAPP_PHONE_NUMBER_ID` in Vercel Environment Variables.
2. In Meta App Dashboard → **WhatsApp → Configuration**, set Callback URL to `https://<your-vercel-app>.vercel.app/api/whatsapp` and your verify token, then subscribe to `messages`.

Signed JSON requests use the [raw-body SHA-256 signature](https://developers.facebook.com/docs/graph-api/webhooks/getting-started) and the configured phone number ID. Graph defaults to [v27.0](https://developers.facebook.com/docs/graph-api/guides/versioning). Override `WHATSAPP_GRAPH_VERSION` when upgrading. Each signed event can contain up to four text messages and 32 KiB. Duplicate message IDs are suppressed locally for 48 hours. Add durable deduplication and a queue before scaling. Replies may incur provider charges.

### Local demo only

The simulator always uses local examples, even when live credentials are configured. It never sends a provider message.

```bash
curl -X POST http://localhost:3000/api/whatsapp/simulate \
  -H "Content-Type: application/json" \
  -d '{"message":"compare 2L milk, brown bread, 18 eggs"}'
```

---

## Project Structure

```text
src/
├── app/
│   ├── api/
│   │   ├── optimize-basket/route.ts   # Proxy for POST /api/v1/grocery/optimize-basket
│   │   └── whatsapp/route.ts          # Twilio TwiML + Meta Cloud API webhook
│   ├── globals.css
│   ├── layout.tsx
│   └── page.tsx
├── components/
│   └── MealPlannerApp.tsx             # Web Meal Planner + Basket UI + WA Simulator
└── lib/
    ├── meals.ts                       # Pork-free SA meal library & ingredient aggregator
    ├── grocery/
    │   ├── client.ts                  # Typed AZ Labs optimize-basket client
    │   ├── demo.ts                    # Realistic SA basket demo fallback
    │   └── types.ts                   # OpenAPI 3.1 basket request/response types
    └── whatsapp/
        ├── parser.ts                  # Natural-language WhatsApp command parser
        ├── formatter.ts               # WhatsApp *bold* reply formatter & TwiML XML
        └── whatsapp.test.ts           # Vitest unit tests
```

## License

MIT — see [LICENSE](./LICENSE).

## Live access

Use a server-only `GROCERY_API_KEY` and a different, random `GROCERY_STARTER_PASSWORD` of at least 16 characters. Enter only the starter password in the app over HTTPS. It stays in memory and travels in the `X-Starter-Password` header. Never place the API key in a public environment variable or share it with clients.

Each running proxy instance allows 10 live requests per minute and 40 units per UTC day. Authentication attempts are capped separately. Upstream calls time out after 8 seconds and redirects are blocked. These in-memory counters reset on restart and do not coordinate serverless workers. Before opening access to other users, add individual authentication and a shared atomic quota at the gateway. Use a dedicated, low-quota API key.

The web and webhook budgets are independent. Basket cost is one unit per item, up to 15 per request. Signed provider messages also have a separate 10 per minute and 40 per day cap. Missing items, partial retailer responses and conditional prices have no verified saving. The API must supply a confirmed baseline and verified savings field.
