import { cookies } from "next/headers";
import { NextRequest, NextResponse } from "next/server";
import {
  generateAiSupportResponse,
  type AiChatHistoryItem,
  type AiConversationContext,
} from "@/lib/aiSupportServer";
import type { CurrencyCode, LanguageCode } from "@/lib/locales";

export const dynamic = "force-dynamic";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const message =
      typeof body?.message === "string" ? body.message.trim().slice(0, 600) : "";

    if (!message) {
      return NextResponse.json(
        { error: "Meddelande krävs" },
        { status: 400 }
      );
    }

    const store = await cookies();
    const authUserId = store.get("shopnow_user_id")?.value?.trim() || null;
    const authEmail =
      store.get("shopnow_customer_email")?.value?.trim().toLowerCase() || null;

    const history: AiChatHistoryItem[] = Array.isArray(body?.history)
      ? body.history
          .slice(-10)
          .filter(
            (item: unknown): item is AiChatHistoryItem =>
              Boolean(item) &&
              typeof item === "object" &&
              ((item as AiChatHistoryItem).role === "user" ||
                (item as AiChatHistoryItem).role === "assistant") &&
              typeof (item as AiChatHistoryItem).text === "string"
          )
          .map((item: AiChatHistoryItem) => ({
            role: item.role,
            text: item.text.slice(0, 500),
          }))
      : [];

    const context: AiConversationContext =
      body?.context && typeof body.context === "object" ? body.context : {};

    const language = (
      typeof body?.language === "string" ? body.language : "sv"
    ) as LanguageCode;
    const currency = (
      typeof body?.currency === "string" ? body.currency : "SEK"
    ) as CurrencyCode;
    const currentPath =
      typeof body?.currentPath === "string" ? body.currentPath.slice(0, 200) : null;

    const result = await generateAiSupportResponse({
      message,
      history,
      context,
      language,
      currency,
      currentPath,
      authUserId,
      authEmail,
    });

    return NextResponse.json(result, {
      headers: { "Cache-Control": "no-store" },
    });
  } catch (error) {
    console.error("POST /api/ai-support error:", error);
    return NextResponse.json(
      {
        error: "AI-kundtjänsten kunde tillfälligt inte nås. Försök igen om ett ögonblick.",
      },
      { status: 500 }
    );
  }
}
