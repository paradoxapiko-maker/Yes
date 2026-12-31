import { cookies } from "next/headers";
import { after, NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { getEmailFrom } from "@/lib/email";
import {
  getUserMarketingPreference,
  sendWelcomeEmailIfConsented,
  setUserMarketingConsent,
} from "@/lib/emailMarketing";

export const dynamic = "force-dynamic";

interface RegisteredUserRow {
  id: string;
  email: string;
  name: string | null;
}

async function resolveAuthenticatedRegisteredUser(): Promise<RegisteredUserRow | null> {
  const store = await cookies();
  const userId = store.get("shopnow_user_id")?.value?.trim();
  const email = store.get("shopnow_customer_email")?.value?.trim().toLowerCase();

  if (userId) {
    const res = await db.execute({
      sql: `SELECT id, email, name FROM users WHERE id = ? LIMIT 1`,
      args: [userId],
    });
    if (res.rows.length > 0) {
      const row = res.rows[0];
      return {
        id: String(row.id),
        email: String(row.email),
        name: typeof row.name === "string" ? row.name : null,
      };
    }
  }

  if (email) {
    const res = await db.execute({
      sql: `SELECT id, email, name FROM users WHERE lower(email) = ? LIMIT 1`,
      args: [email],
    });
    if (res.rows.length > 0) {
      const row = res.rows[0];
      return {
        id: String(row.id),
        email: String(row.email),
        name: typeof row.name === "string" ? row.name : null,
      };
    }
  }

  return null;
}

export async function GET() {
  try {
    const user = await resolveAuthenticatedRegisteredUser();
    if (!user) {
      return NextResponse.json({
        authenticated: false,
        registered: false,
        email: null,
        optIn: false,
        consentedAt: null,
        unsubscribedAt: null,
        senderAddress: getEmailFrom(),
      });
    }

    const pref = await getUserMarketingPreference({
      userId: user.id,
      email: user.email,
    });

    return NextResponse.json({
      authenticated: true,
      registered: true,
      email: user.email,
      optIn: Boolean(pref && pref.marketing_opt_in === 1 && !pref.unsubscribed_at),
      consentedAt: pref?.consented_at ?? null,
      unsubscribedAt: pref?.unsubscribed_at ?? null,
      senderAddress: getEmailFrom(),
    });
  } catch (error) {
    console.error("GET /api/email/preferences error:", error);
    return NextResponse.json(
      { error: "Kunde inte hämta e-postinställningar" },
      { status: 500 }
    );
  }
}

export async function POST(request: NextRequest) {
  try {
    const user = await resolveAuthenticatedRegisteredUser();
    if (!user) {
      return NextResponse.json(
        {
          error:
            "Endast registrerade och inloggade kunder kan hantera e-postmarknadsföring.",
        },
        { status: 401 }
      );
    }

    const body = await request.json();
    const optIn = Boolean(body?.optIn);
    const rawSource = body?.source;
    const source: "account" | "footer" =
      rawSource === "footer" ? "footer" : "account";

    const updated = await setUserMarketingConsent({
      userId: user.id,
      email: user.email,
      name: user.name,
      optIn,
      source,
    });

    // Om kunden aktiverar marknadsföring och ännu inte fått sitt välkomstmejl, skicka det automatiskt
    if (optIn && !updated.welcome_sent_at) {
      after(async () => {
        try {
          await sendWelcomeEmailIfConsented({
            userId: user.id,
            email: user.email,
            name: user.name,
          });
        } catch (welcomeErr) {
          console.error("Post-consent welcome email failed:", welcomeErr);
        }
      });
    }

    return NextResponse.json({
      success: true,
      email: updated.email,
      optIn: updated.marketing_opt_in === 1 && !updated.unsubscribed_at,
      consentedAt: updated.consented_at,
      unsubscribedAt: updated.unsubscribed_at,
      senderAddress: getEmailFrom(),
    });
  } catch (error) {
    console.error("POST /api/email/preferences error:", error);
    return NextResponse.json(
      { error: "Kunde inte uppdatera e-postinställningar" },
      { status: 500 }
    );
  }
}
