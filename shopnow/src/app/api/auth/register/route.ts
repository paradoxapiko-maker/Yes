import { after, NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import bcrypt from "bcryptjs";
import {
  runPostRegistrationEmailSequence,
  setUserMarketingConsent,
} from "@/lib/emailMarketing";

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();
    const { name, email, password, marketingConsent } = body;

    if (!email || !password) {
      return NextResponse.json(
        { error: "E-post och lösenord krävs" },
        { status: 400 }
      );
    }

    // Check if user exists
    const existing = await db.execute({
      sql: `SELECT id FROM users WHERE email = ?`,
      args: [email],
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
      args: [id, name || null, email, hashedPassword],
    });

    // Spara marknadsföringsinställning och kör automatiskt flöde:
    // 1. Välkomstmejl direkt, 2. Erbjudanden & rabattkuponger efter 1 minut, 3. Var 16:e timme
    try {
      const optIn = marketingConsent !== false;
      await setUserMarketingConsent({
        userId: id,
        email,
        name: name || null,
        optIn,
        source: "register",
      });
      after(async () => {
        try {
          await runPostRegistrationEmailSequence({
            userId: id,
            email,
            name: name || null,
            sendWelcome: optIn,
          });
        } catch (seqErr) {
          console.error("Post-register email sequence failed:", seqErr);
        }
      });
    } catch (emailPrefErr) {
      console.error("Post-register email preference hook failed:", emailPrefErr);
    }

    return NextResponse.json({ success: true, id }, { status: 201 });
  } catch (error) {
    console.error("Registration error:", error);
    return NextResponse.json(
      { error: "Något gick fel vid registrering" },
      { status: 500 }
    );
  }
}
