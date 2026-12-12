import { NextResponse } from "next/server";
import { readBody } from "@/lib/guard";
import { reply } from "@/lib/whatsapp/reply";

export async function POST(request: Request) {
  try {
    const { message, area } = JSON.parse((await readBody(request, 4096)).toString("utf8"));
    if (typeof message !== "string" || message.length > 1200 || (area != null && typeof area !== "string")) {
      throw new Error("Invalid input");
    }
    return NextResponse.json({ provider: "simulator", demo: true, reply: await reply(message, true, area) });
  } catch {
    return NextResponse.json({ error: { message: "Invalid simulator request." } }, { status: 400 });
  }
}
