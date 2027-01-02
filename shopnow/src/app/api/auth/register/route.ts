import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import bcrypt from "bcryptjs";
import {
  runPostRegistrationEmailSequence,
  setUserMarketingConsent,
} from "@/lib/emailMarketing";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, email, password, marketingConsent } = body;

    const normalizedEmail =
      typeof email === "string" ? email.trim().toLowerCase() : "";
    const normalizedName =
      typeof name === "string" && name.trim() ? name.trim() : null;

    if (!normalizedEmail || !password) {
      return NextResponse.json(
        { error: "E-post och lösenord krävs" },
        { status: 400 }
      );
    }

    // Check if user exists (case-insensitive)
    const existing = await db.execute({
      sql: `SELECT id FROM users WHERE lower(email) = ?`,
      args: [normalizedEmail],
    });

    if (existing.rows.length > 0) {
      return NextResponse.json(
        { error: "En användare med den e-postadressen finns redan" },
        { status: 409 }
      );
    }

    const hashedPassword = await bcrypt.hash(password, 10);
    const id = crypto.randomUUID();

    await db.execute({
      sql: `INSERT INTO users (id, name, email, password, role) VALUES (?, ?, ?, ?, 'USER')`,
      args: [id, normalizedName, normalizedEmail, hashedPassword],
    });

    // Spara marknadsföringsinställning och kör automatiskt flöde i strikt ordning:
    // 1. Registreringsbekräftelse direkt (inväntas så den garanterat skickas)
    // 2. Den aktuella rabattkupongen skickas automatiskt direkt efter bekräftad
    //    registrering (en kupong åt gången, aldrig alla samtidigt, med varierande produkter)
    // 3. Därefter skickas nya, icke-upprepade erbjudanden enligt konfigurerat intervall
    let emailSequence: {
      confirmationSent: boolean;
      welcomeSent: boolean;
      welcomeScheduled: boolean;
      welcomeScheduledAt?: string;
      welcomeCouponCode?: string;
      welcomeDiscountPercent?: number;
    } = {
      confirmationSent: false,
      welcomeSent: false,
      welcomeScheduled: false,
    };

    try {
      // Aktivera automatiskt erbjudandemejl (1 minut efter registreringsbekräftelsen)
      // samt återkommande utskick om inte kunden uttryckligen valt bort det (avregistrering med 1 klick i varje mejl)
      const optIn = marketingConsent !== false;
      await setUserMarketingConsent({
        userId: id,
        email: normalizedEmail,
        name: normalizedName,
        optIn,
        source: "register",
      });

      const seq = await runPostRegistrationEmailSequence({
        userId: id,
        email: normalizedEmail,
        name: normalizedName,
        sendWelcome: optIn,
      });

      emailSequence = {
        confirmationSent: seq.confirmation.sent,
        welcomeSent: Boolean(seq.welcome?.sent),
        welcomeScheduled: Boolean(seq.welcome?.sent),
        welcomeScheduledAt: seq.welcome?.scheduledAt,
        welcomeCouponCode: seq.welcome?.couponCode,
        welcomeDiscountPercent: seq.welcome?.discountPercent,
      };
    } catch (emailErr) {
      console.error("Post-register email sequence failed:", emailErr);
    }

    return NextResponse.json(
      { success: true, id, emailSequence },
      { status: 201 }
    );
  } catch (error) {
    console.error("Registration error:", error);
    return NextResponse.json(
      { error: "Något gick fel vid registrering" },
      { status: 500 }
    );
  }
}
