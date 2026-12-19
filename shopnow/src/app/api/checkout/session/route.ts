import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { db } from "@/lib/db";

const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: "2026-11-18.endive",
});

export async function GET(request: NextRequest) {
  try {
    const { searchParams } = new URL(request.url);
    const sessionId = searchParams.get("session_id");

    if (!sessionId) {
      return NextResponse.json(
        { error: "Session ID saknas" },
        { status: 400 }
      );
    }

    // Hämta session från Stripe
    const session = await stripe.checkout.sessions.retrieve(sessionId);

    if (!session) {
      return NextResponse.json(
        { error: "Session hittades inte" },
        { status: 404 }
      );
    }

    // Hitta ordern i databasen baserat på stripe_session_id
    const orderResult = await db.execute({
      sql: `SELECT order_number, total, customer_email FROM orders WHERE stripe_session_id = ? LIMIT 1`,
      args: [sessionId],
    });

    if (orderResult.rows.length > 0) {
      const order = orderResult.rows[0];
      return NextResponse.json({
        orderNumber: order.order_number as string,
        total: Number(order.total),
        email: order.customer_email as string,
      });
    }

    // Om order inte finns än (webhook kanske inte har körts än)
    return NextResponse.json({
      orderNumber: null,
      total: session.amount_total ? session.amount_total / 100 : 0,
      email: session.customer_email || session.metadata?.email || null,
    });
  } catch (error) {
    console.error("Session fetch error:", error);
    return NextResponse.json(
      { error: "Kunde inte hämta sessionsinformation" },
      { status: 500 }
    );
  }
}
