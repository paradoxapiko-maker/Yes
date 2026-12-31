import { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  createPromoMessage,
  deletePromoMessage,
  getPromoMessages,
  updatePromoMessage,
} from "@/lib/promoMessages";

export const dynamic = "force-dynamic";

async function isAuthenticated(): Promise<boolean> {
  const store = await cookies();
  return Boolean(
    store.get("shopnow_user_id")?.value ||
      store.get("shopnow_customer_email")?.value
  );
}

export async function GET(request: NextRequest) {
  try {
    const wantAll = request.nextUrl.searchParams.get("all") === "true";
    if (wantAll) {
      if (!(await isAuthenticated())) {
        return NextResponse.json({ error: "Inte inloggad" }, { status: 401 });
      }
      const messages = await getPromoMessages(true);
      return NextResponse.json(messages, {
        headers: { "Cache-Control": "no-store" },
      });
    }

    const messages = await getPromoMessages(false);
    return NextResponse.json(messages, {
      headers: {
        "Cache-Control": "public, s-maxage=30, stale-while-revalidate=60",
      },
    });
  } catch (error) {
    console.error("GET /api/promo-messages error:", error);
    return NextResponse.json(
      { error: "Kunde inte hämta kampanjmeddelanden" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    if (!(await isAuthenticated())) {
      return NextResponse.json({ error: "Inte inloggad" }, { status: 401 });
    }

    const body = await request.json();
    const created = await createPromoMessage({
      text: body?.text,
      badge: body?.badge,
      href: body?.href,
      bg_color: body?.bg_color,
      text_color: body?.text_color,
      sort_order: body?.sort_order,
      is_active: body?.is_active,
    });

    return NextResponse.json(created, { status: 201 });
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Kunde inte skapa kampanjmeddelande";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function PATCH(request: NextRequest) {
  try {
    if (!(await isAuthenticated())) {
      return NextResponse.json({ error: "Inte inloggad" }, { status: 401 });
    }

    const body = await request.json();
    const id = typeof body?.id === "string" ? body.id.trim() : "";
    if (!id) {
      return NextResponse.json({ error: "ID saknas" }, { status: 400 });
    }

    const updated = await updatePromoMessage(id, {
      text: body?.text,
      badge: body?.badge,
      href: body?.href,
      bg_color: body?.bg_color,
      text_color: body?.text_color,
      sort_order: body?.sort_order,
      is_active: body?.is_active,
    });

    if (!updated) {
      return NextResponse.json(
        { error: "Kampanjmeddelandet hittades inte" },
        { status: 404 }
      );
    }

    return NextResponse.json(updated);
  } catch (error) {
    const message =
      error instanceof Error
        ? error.message
        : "Kunde inte uppdatera kampanjmeddelande";
    return NextResponse.json({ error: message }, { status: 400 });
  }
}

export async function DELETE(request: NextRequest) {
  try {
    if (!(await isAuthenticated())) {
      return NextResponse.json({ error: "Inte inloggad" }, { status: 401 });
    }

    const id = request.nextUrl.searchParams.get("id")?.trim() ?? "";
    if (!id) {
      return NextResponse.json({ error: "ID saknas" }, { status: 400 });
    }

    const deleted = await deletePromoMessage(id);
    if (!deleted) {
      return NextResponse.json(
        { error: "Kampanjmeddelandet hittades inte" },
        { status: 404 }
      );
    }

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("DELETE /api/promo-messages error:", error);
    return NextResponse.json(
      { error: "Kunde inte ta bort kampanjmeddelande" },
      { status: 500 }
    );
  }
}
