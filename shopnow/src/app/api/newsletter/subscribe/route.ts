import { NextRequest, NextResponse } from "next/server";
import {
  subscribeToNewsletter,
  type NewsletterChannel,
} from "@/lib/newsletter";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        {
          success: false,
          code: "INVALID_REQUEST",
          error: "Ogiltigt begäransformat.",
        },
        { status: 400 }
      );
    }

    const payload =
      body && typeof body === "object"
        ? (body as Record<string, unknown>)
        : {};

    const channel =
      typeof payload.channel === "string"
        ? (payload.channel.trim().toLowerCase() as NewsletterChannel)
        : ("" as NewsletterChannel);
    const value = typeof payload.value === "string" ? payload.value : "";
    const countryDialCode =
      typeof payload.countryDialCode === "string"
        ? payload.countryDialCode
        : null;
    const language =
      typeof payload.language === "string" ? payload.language : "sv";
    const source =
      typeof payload.source === "string" ? payload.source : "footer";

    const result = await subscribeToNewsletter({
      channel,
      value,
      countryDialCode,
      language,
      source,
    });

    if (!result.success) {
      return NextResponse.json(
        {
          success: false,
          code: result.code,
          error: result.message,
        },
        { status: result.status }
      );
    }

    return NextResponse.json(
      {
        success: true,
        code: result.code,
        subscriberId: result.subscriberId,
        channel: result.channel,
        contactValue: result.contactValue,
        confirmationEmailSent: result.confirmationEmailSent,
        confirmationSmsSent: result.confirmationSmsSent,
        smsSkippedNoCredits: result.smsSkippedNoCredits,
        confirmationProvider: result.confirmationProvider,
        confirmationMessageId: result.confirmationMessageId,
        supportNotified: result.supportNotified,
        message: result.message,
      },
      { status: result.status }
    );
  } catch (error) {
    console.error("POST /api/newsletter/subscribe error:", error);
    return NextResponse.json(
      {
        success: false,
        code: "SERVER_ERROR",
        error: "Något gick fel vid registreringen. Försök igen om en stund.",
      },
      { status: 500 }
    );
  }
}
