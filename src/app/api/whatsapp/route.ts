import { NextRequest, NextResponse } from "next/server";
import { GroceryApiError, normalizeArea, optimizeBasket } from "@/lib/grocery/client";
import { aggregateMealIngredients, pickBudgetMeals } from "@/lib/meals";
import {
  buildTwimlReply,
  formatBasketForWhatsApp,
  formatWhatsAppHelp,
} from "@/lib/whatsapp/formatter";
import { parseWhatsAppCommand } from "@/lib/whatsapp/parser";

export const dynamic = "force-dynamic";

async function processWhatsAppText(
  messageText: string,
  overrideArea?: string,
  overrideDelivery?: boolean,
): Promise<{ replyText: string; demo: boolean }> {
  const command = parseWhatsAppCommand(messageText);
  if (command.type === "help") {
    return { replyText: formatWhatsAppHelp(), demo: !process.env.GROCERY_API_KEY?.trim() };
  }

  const defaultArea = normalizeArea(overrideArea ?? process.env.WHATSAPP_DEFAULT_AREA);
  const area = command.area ?? defaultArea;
  const includeDeliveryFees = overrideDelivery ?? command.includeDeliveryFees;

  if (command.type === "plan") {
    const meals = pickBudgetMeals(command.mealCount, command.category);
    const items = aggregateMealIngredients(meals.map((meal) => meal.id));
    const result = await optimizeBasket({ items, area, includeDeliveryFees });
    return {
      replyText: formatBasketForWhatsApp(result.data, {
        meals,
        demo: result.demo,
        includeDeliveryFees,
      }),
      demo: result.demo,
    };
  }

  const result = await optimizeBasket({
    items: command.items,
    area,
    includeDeliveryFees,
  });

  return {
    replyText: formatBasketForWhatsApp(result.data, {
      demo: result.demo,
      includeDeliveryFees,
    }),
    demo: result.demo,
  };
}

/**
 * Meta WhatsApp Cloud API webhook verification challenge.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const mode = searchParams.get("hub.mode");
  const token = searchParams.get("hub.verify_token");
  const challenge = searchParams.get("hub.challenge");
  const expectedToken = process.env.WHATSAPP_VERIFY_TOKEN?.trim() || "azlabs-grocery-verify";

  if (mode === "subscribe" && token === expectedToken && challenge) {
    return new NextResponse(challenge, {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }

  return NextResponse.json(
    {
      status: "ok",
      webhook: "AZ Labs SA Grocery WhatsApp Bot",
      supports: ["Twilio WhatsApp (form-urlencoded -> TwiML XML)", "Meta WhatsApp Cloud API (JSON)", "Direct JSON simulator"],
    },
    { status: mode === "subscribe" ? 403 : 200 },
  );
}

interface MetaWebhookPayload {
  object?: string;
  entry?: Array<{
    changes?: Array<{
      value?: {
        messages?: Array<{
          from?: string;
          type?: string;
          text?: { body?: string };
        }>;
      };
    }>;
  }>;
  message?: string;
  area?: string;
  includeDeliveryFees?: boolean;
}

async function sendMetaCloudReply(to: string, text: string): Promise<boolean> {
  const token = process.env.WHATSAPP_ACCESS_TOKEN?.trim();
  const phoneNumberId = process.env.WHATSAPP_PHONE_NUMBER_ID?.trim();
  if (!token || !phoneNumberId) return false;

  const response = await fetch(
    `https://graph.facebook.com/v21.0/${encodeURIComponent(phoneNumberId)}/messages`,
    {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        messaging_product: "whatsapp",
        to,
        type: "text",
        text: { body: text },
      }),
    },
  );
  return response.ok;
}

/**
 * Unified POST handler supporting:
 * 1. Twilio WhatsApp webhooks (application/x-www-form-urlencoded -> TwiML XML)
 * 2. Meta WhatsApp Cloud API webhooks (application/json -> Graph API send + JSON ack)
 * 3. Direct simulator / curl calls ({ message: "compare 2L milk, brown bread, 18 eggs" })
 */
export async function POST(request: NextRequest) {
  const contentType = request.headers.get("content-type") ?? "";

  try {
    // 1. Twilio WhatsApp Webhook (form-urlencoded)
    if (contentType.includes("application/x-www-form-urlencoded")) {
      const formData = await request.formData();
      const bodyText = String(formData.get("Body") ?? "");
      const { replyText } = await processWhatsAppText(bodyText);
      return new NextResponse(buildTwimlReply(replyText), {
        status: 200,
        headers: { "Content-Type": "application/xml; charset=utf-8" },
      });
    }

    // 2. Meta Cloud API or Direct JSON Simulator
    const payload = (await request.json()) as MetaWebhookPayload;

    const metaMessage = payload.entry?.[0]?.changes?.[0]?.value?.messages?.[0];
    if (metaMessage) {
      const text = metaMessage.text?.body ?? "";
      const sender = metaMessage.from ?? "";
      const { replyText, demo } = await processWhatsAppText(text);
      const sentViaGraphApi = sender ? await sendMetaCloudReply(sender, replyText) : false;

      return NextResponse.json({
        provider: "meta-cloud-api",
        to: sender,
        sentViaGraphApi,
        demo,
        reply: replyText,
      });
    }

    if (typeof payload.message === "string") {
      const { replyText, demo } = await processWhatsAppText(
        payload.message,
        payload.area,
        payload.includeDeliveryFees,
      );
      return NextResponse.json({
        provider: "simulator",
        demo,
        reply: replyText,
      });
    }

    return NextResponse.json({ status: "ignored" }, { status: 200 });
  } catch (error) {
    const message =
      error instanceof GroceryApiError
        ? `Could not fetch live grocery prices (${error.message}). Try again shortly.`
        : "Sorry, something went wrong while optimizing your grocery basket.";

    if (contentType.includes("application/x-www-form-urlencoded")) {
      return new NextResponse(buildTwimlReply(message), {
        status: 200,
        headers: { "Content-Type": "application/xml; charset=utf-8" },
      });
    }

    return NextResponse.json({ error: { message } }, { status: 500 });
  }
}
