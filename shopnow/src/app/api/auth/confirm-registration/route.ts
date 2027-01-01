import { after, NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import {
  completeRegistrationConfirmation,
  CONFIRMATION_HANDOFF_COOKIE,
} from "@/lib/registrationConfirmation";
import {
  getUserMarketingPreference,
  sendWelcomeEmailIfConsented,
} from "@/lib/emailMarketing";

export const dynamic = "force-dynamic";

function resolveSafeTargetPath(rawTarget: string | null): string {
  if (!rawTarget) return "/";
  const trimmed = rawTarget.trim();
  if (trimmed.startsWith("/") && !trimmed.startsWith("//")) {
    return trimmed;
  }
  return "/";
}

/**
 * Slutför kundens registreringsbekräftelse när kunden klickar på länken i
 * bekräftelsemejlet och skickar kunden vidare till webbplatsen där kundens
 * aktuella, giltiga rabattkuponger och erbjudanden visas automatiskt (Temu-flöde).
 */
export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token")?.trim() || "";
  const rawTo = request.nextUrl.searchParams.get("to");
  const targetPath = resolveSafeTargetPath(rawTo);
  const origin = request.nextUrl.origin;

  if (!token) {
    return NextResponse.redirect(new URL("/", origin), 302);
  }

  try {
    const result = await completeRegistrationConfirmation(token);
    if (!result.valid || !result.record) {
      const fallbackUrl = new URL("/", origin);
      fallbackUrl.searchParams.set(
        "registration_confirm_error",
        result.expired ? "expired" : "invalid"
      );
      const errRes = NextResponse.redirect(fallbackUrl, 302);
      errRes.headers.set("Cache-Control", "no-store");
      return errRes;
    }

    const record = result.record;
    const destination = new URL(targetPath, origin);
    destination.searchParams.set("registration_confirmed", "1");
    destination.searchParams.set("confirm_token", record.token);

    const response = NextResponse.redirect(destination, 302);
    response.headers.set("Cache-Control", "no-store");

    const isProd = process.env.NODE_ENV === "production";

    // Kortsiktig handoff-cookie som backup om webbläsaren/klienten navigerar om
    response.cookies.set(CONFIRMATION_HANDOFF_COOKIE, record.token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isProd,
      path: "/",
      maxAge: 60 * 15, // 15 minuter
    });

    // Logga in kunden automatiskt om bekräftelsen gäller ett registrerat konto
    if (record.user_id) {
      const userCheck = await db
        .execute({
          sql: `SELECT id, email, name FROM users WHERE id = ? LIMIT 1`,
          args: [record.user_id],
        })
        .catch(() => ({ rows: [] as Record<string, unknown>[] }));

      if (userCheck.rows.length > 0) {
        const user = userCheck.rows[0];
        const userId = String(user.id);
        const userEmail = String(user.email).toLowerCase();
        const userName =
          typeof user.name === "string" ? user.name : record.customer_name;

        const sessionCookieOpts = {
          httpOnly: true,
          sameSite: "lax" as const,
          secure: isProd,
          path: "/",
          maxAge: 60 * 60 * 24 * 365,
        };
        response.cookies.set("shopnow_user_id", userId, sessionCookieOpts);
        response.cookies.set(
          "shopnow_customer_email",
          userEmail,
          sessionCookieOpts
        );

        // Säkerställ att samtyckt kund även får sitt välkomstkupongmejl om det saknas
        after(async () => {
          try {
            const pref = await getUserMarketingPreference({ userId });
            if (
              pref &&
              pref.marketing_opt_in === 1 &&
              !pref.unsubscribed_at &&
              !pref.welcome_sent_at
            ) {
              await sendWelcomeEmailIfConsented({
                userId,
                email: userEmail,
                name: userName,
              });
            }
          } catch (err) {
            console.error(
              "Post-confirmation background welcome coupon dispatch failed:",
              err
            );
          }
        });
      }
    }

    return response;
  } catch (error) {
    console.error("GET /api/auth/confirm-registration error:", error);
    const fallbackUrl = new URL("/", origin);
    const res = NextResponse.redirect(fallbackUrl, 302);
    res.headers.set("Cache-Control", "no-store");
    return res;
  }
}
