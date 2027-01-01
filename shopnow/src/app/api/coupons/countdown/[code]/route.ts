import { NextRequest, NextResponse } from "next/server";
import { getCouponByCode } from "@/lib/coupons";
import { generateCountdownGif } from "@/lib/countdownGif";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

/**
 * Dynamisk, levande nedräknings-GIF (/api/coupons/countdown/[code]) för e-postutskick.
 * Läser alltid kupongens verkliga sluttid och aktiva status från databasen så att
 * nedräkningen aldrig visar påhittad tid och växlar till "KAMPANJEN ÄR AVSLUTAD"
 * så snart erbjudandet har löpt ut.
 */
export async function GET(
  request: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code: rawCodeParam } = await context.params;
  const code = decodeURIComponent(rawCodeParam || "")
    .trim()
    .toUpperCase()
    .slice(0, 40);

  const sp = request.nextUrl.searchParams;
  const dbCoupon = code ? await getCouponByCode(code).catch(() => null) : null;

  const expiresAtIso = dbCoupon?.expires_at ?? sp.get("exp") ?? null;
  const expiresMs = expiresAtIso ? Date.parse(expiresAtIso) : Number.NaN;
  const nowMs = Date.now();

  const isExpiredOrInactive = Boolean(
    (dbCoupon &&
      (dbCoupon.is_active !== 1 ||
        dbCoupon.used_count >= dbCoupon.max_uses)) ||
      !Number.isFinite(expiresMs) ||
      nowMs >= expiresMs
  );

  const label = sp.get("label")?.trim() || "ERBJUDANDET GÄLLER I";
  const result = generateCountdownGif({
    expiresAtIso,
    isExpiredOrInactive,
    label,
    nowMs,
    frameCount: 60,
  });

  return new NextResponse(new Uint8Array(result.buffer), {
    status: 200,
    headers: {
      "Content-Type": "image/gif",
      "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      Pragma: "no-cache",
      Expires: "0",
      "X-Noweste-Countdown-State": result.expired ? "expired" : "active",
    },
  });
}
