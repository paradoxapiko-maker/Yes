import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import {
  COUPON_TIERS,
  getCouponByCode,
  normalizeToCouponTier,
  type CouponVisualTheme,
} from "@/lib/coupons";
import { getCouponCampaignProfileByTheme } from "@/lib/couponVisuals";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface ThemePalette {
  cardBg: string;
  accent: string;
  accentSoft: string;
  textPrimary: string;
  textMuted: string;
  ctaBg: string;
  ctaText: string;
  codeBg: string;
  codeBorder: string;
  codeText: string;
  leftFallbackBg: string;
  glowColor: string;
}

const PALETTES: Record<CouponVisualTheme, ThemePalette> = {
  candlelight: {
    cardBg: "#1b1410",
    accent: "#f59e0b",
    accentSoft: "rgba(245, 158, 11, 0.18)",
    textPrimary: "#fffaf2",
    textMuted: "#e7d3bc",
    ctaBg: "#f59e0b",
    ctaText: "#1b1410",
    codeBg: "rgba(255, 250, 242, 0.1)",
    codeBorder: "#f59e0b",
    codeText: "#fffaf2",
    leftFallbackBg: "linear-gradient(155deg, #2b1a10 0%, #592e14 55%, #1c120d 100%)",
    glowColor: "rgba(251, 191, 36, 0.45)",
  },
  coral_flash: {
    cardBg: "#111114",
    accent: "#fa6338",
    accentSoft: "rgba(250, 99, 56, 0.2)",
    textPrimary: "#ffffff",
    textMuted: "#d4d4d8",
    ctaBg: "#fa6338",
    ctaText: "#ffffff",
    codeBg: "rgba(255, 255, 255, 0.08)",
    codeBorder: "#fa6338",
    codeText: "#ffffff",
    leftFallbackBg: "linear-gradient(145deg, #fa6338 0%, #c2410c 55%, #18181b 100%)",
    glowColor: "rgba(250, 99, 56, 0.42)",
  },
  crimson_drop: {
    cardBg: "#180a10",
    accent: "#f43f5e",
    accentSoft: "rgba(244, 63, 94, 0.22)",
    textPrimary: "#ffffff",
    textMuted: "#fecdd3",
    ctaBg: "#f43f5e",
    ctaText: "#ffffff",
    codeBg: "rgba(255, 241, 242, 0.1)",
    codeBorder: "#fb7185",
    codeText: "#ffffff",
    leftFallbackBg: "linear-gradient(145deg, #be123c 0%, #881337 55%, #180a10 100%)",
    glowColor: "rgba(244, 63, 94, 0.4)",
  },
  noir_vip: {
    cardBg: "#ffffff",
    accent: "#111113",
    accentSoft: "#f4f4f5",
    textPrimary: "#111113",
    textMuted: "#52525b",
    ctaBg: "#111113",
    ctaText: "#ffffff",
    codeBg: "#f8f8fa",
    codeBorder: "#111113",
    codeText: "#111113",
    leftFallbackBg: "linear-gradient(145deg, #18181b 0%, #3f3f46 55%, #09090b 100%)",
    glowColor: "rgba(255, 255, 255, 0.22)",
  },
  emerald_fresh: {
    cardBg: "#0d2626",
    accent: "#10b981",
    accentSoft: "rgba(16, 185, 129, 0.2)",
    textPrimary: "#f8fffe",
    textMuted: "#a7f3d0",
    ctaBg: "#10b981",
    ctaText: "#06201a",
    codeBg: "rgba(255, 255, 255, 0.08)",
    codeBorder: "#34d399",
    codeText: "#ffffff",
    leftFallbackBg: "linear-gradient(145deg, #0f766e 0%, #115e59 55%, #0d2626 100%)",
    glowColor: "rgba(52, 211, 153, 0.35)",
  },
};

function formatShortExpirySv(iso?: string | null): string {
  if (!iso) return "BEGRÄNSAD TID";
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return "BEGRÄNSAD TID";
  const d = new Date(ms);
  const formatted = d.toLocaleString("sv-SE", {
    timeZone: "Europe/Stockholm",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
  return `T.O.M. ${formatted.toUpperCase()}`;
}

async function fetchImageAsDataUri(url?: string | null): Promise<string | null> {
  if (!url || !/^https?:\/\//i.test(url)) return null;
  if (url.includes("picsum.photos")) return null;

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 2500);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { accept: "image/jpeg,image/png,image/webp,*/*;q=0.5" },
    });
    if (!res.ok) return null;
    const contentType = res.headers.get("content-type")?.split(";")[0]?.trim() ?? "";
    if (!["image/jpeg", "image/jpg", "image/png", "image/webp"].includes(contentType)) {
      return null;
    }
    const buf = await res.arrayBuffer();
    if (buf.byteLength === 0 || buf.byteLength > 2_500_000) return null;
    return `data:${contentType};base64,${Buffer.from(buf).toString("base64")}`;
  } catch {
    return null;
  } finally {
    clearTimeout(timeout);
  }
}

function resolveTheme(
  rawTheme: string | null | undefined,
  percent: number
): CouponVisualTheme {
  if (
    rawTheme === "candlelight" ||
    rawTheme === "coral_flash" ||
    rawTheme === "crimson_drop" ||
    rawTheme === "noir_vip" ||
    rawTheme === "emerald_fresh"
  ) {
    return rawTheme;
  }
  if (percent >= 40) return "crimson_drop";
  if (percent >= 30) return "coral_flash";
  if (percent >= 20) return "candlelight";
  return "noir_vip";
}

export async function GET(
  request: NextRequest,
  context: { params: Promise<{ code: string }> }
) {
  const { code: rawCodeParam } = await context.params;
  const code = decodeURIComponent(rawCodeParam || "NOWESTE")
    .trim()
    .toUpperCase()
    .slice(0, 40);

  const sp = request.nextUrl.searchParams;

  // Hämta live-data från databasen om kupongen finns — så uppdaterade villkor & bilder visas direkt!
  const dbCoupon = await getCouponByCode(code).catch(() => null);

  const rawPercent = dbCoupon
    ? dbCoupon.discount_percent
    : Number(sp.get("p") ?? 15);
  const tierPercent = normalizeToCouponTier(rawPercent);
  const tierSpec = COUPON_TIERS[tierPercent];
  const deductionSek = dbCoupon
    ? dbCoupon.max_deduction_sek
    : Math.min(
        Number(sp.get("d") ?? tierSpec.maxDeductionSek) || tierSpec.maxDeductionSek,
        tierSpec.maxDeductionSek
      );

  const theme = resolveTheme(dbCoupon?.visual_theme ?? sp.get("t"), tierPercent);
  const palette = PALETTES[theme];
  const profile = getCouponCampaignProfileByTheme(theme);

  const categoryLabel = (
    dbCoupon?.category_label ||
    sp.get("cat") ||
    profile.categoryLabel
  )
    .trim()
    .slice(0, 28);

  const kickerLabel = (
    dbCoupon?.campaign_label ||
    sp.get("l") ||
    profile.kickerLabel
  )
    .trim()
    .toUpperCase()
    .slice(0, 34);

  const expiresAt = dbCoupon?.expires_at ?? sp.get("exp") ?? null;
  const expiresMs = expiresAt ? Date.parse(expiresAt) : Number.NaN;
  const isExpiredOrInactive = Boolean(
    dbCoupon &&
      (dbCoupon.is_active !== 1 ||
        dbCoupon.used_count >= dbCoupon.max_uses ||
        (Number.isFinite(expiresMs) && Date.now() > expiresMs))
  );

  const expiryText = isExpiredOrInactive
    ? "ERBJUDANDET HAR LÖPT UT"
    : formatShortExpirySv(expiresAt);

  const minOrderSek = dbCoupon?.min_order_sek ?? 0;
  const imageUrl = dbCoupon?.image_url || sp.get("img") || null;
  const photoDataUri = await fetchImageAsDataUri(imageUrl);

  const response = new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "460px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#ffffff",
          padding: "16px",
          fontFamily: "sans-serif",
        }}
      >
        {/* Huvudkupongkort med tydliga kanter och stark kontrast */}
        <div
          style={{
            width: "1168px",
            height: "428px",
            display: "flex",
            flexDirection: "row",
            borderRadius: "24px",
            overflow: "hidden",
            border: `4px solid ${palette.accent}`,
            backgroundColor: palette.cardBg,
            position: "relative",
          }}
        >
          {/* VÄNSTER PANEL: Stämningsfull produktbild / levande ljus */}
          <div
            style={{
              width: "456px",
              height: "420px",
              display: "flex",
              position: "relative",
              overflow: "hidden",
              backgroundImage: palette.leftFallbackBg,
            }}
          >
            {photoDataUri ? (
              /* eslint-disable-next-line @next/next/no-img-element */
              <img
                src={photoDataUri}
                alt={categoryLabel}
                width={456}
                height={420}
                style={{
                  width: "456px",
                  height: "420px",
                  objectFit: "cover",
                }}
              />
            ) : (
              /* Stämningsfull redaktionell fallback med varmt ljus & lyxig känsla */
              <div
                style={{
                  width: "456px",
                  height: "420px",
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  justifyContent: "center",
                  position: "relative",
                }}
              >
                <div
                  style={{
                    width: "240px",
                    height: "240px",
                    borderRadius: "999px",
                    backgroundColor: palette.glowColor,
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "center",
                  }}
                >
                  <div
                    style={{
                      width: "136px",
                      height: "136px",
                      borderRadius: "999px",
                      backgroundColor: "rgba(255,255,255,0.22)",
                      display: "flex",
                      flexDirection: "column",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                  >
                    {/* Minimalistisk ljuslåga & glöd */}
                    <div
                      style={{
                        width: "28px",
                        height: "44px",
                        borderRadius: "999px 999px 999px 999px",
                        backgroundColor: "#fde68a",
                        marginBottom: "6px",
                      }}
                    />
                    <div
                      style={{
                        width: "54px",
                        height: "62px",
                        borderRadius: "8px",
                        backgroundColor: "#fffaf0",
                        border: "2px solid rgba(0,0,0,0.08)",
                      }}
                    />
                  </div>
                </div>
              </div>
            )}

            {/* Diskret mörk gradient i nederkant för maximal läsbarhet */}
            <div
              style={{
                position: "absolute",
                left: 0,
                right: 0,
                bottom: 0,
                height: "145px",
                backgroundImage:
                  "linear-gradient(180deg, rgba(0,0,0,0) 0%, rgba(0,0,0,0.78) 100%)",
                display: "flex",
              }}
            />

            {/* NOWESTE-märke uppe till vänster */}
            <div
              style={{
                position: "absolute",
                top: "20px",
                left: "20px",
                display: "flex",
                alignItems: "center",
                backgroundColor: "rgba(17,17,19,0.88)",
                color: "#ffffff",
                padding: "8px 16px",
                borderRadius: "999px",
                fontSize: "16px",
                fontWeight: 900,
                letterSpacing: "4px",
              }}
            >
              NOWESTE
            </div>

            {/* Kategori-badge nere till vänster */}
            <div
              style={{
                position: "absolute",
                bottom: "20px",
                left: "20px",
                right: "20px",
                display: "flex",
                alignItems: "center",
                gap: "10px",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  backgroundColor: "rgba(255,255,255,0.95)",
                  color: "#111113",
                  padding: "8px 16px",
                  borderRadius: "8px",
                  fontSize: "17px",
                  fontWeight: 800,
                  letterSpacing: "0.8px",
                  textTransform: "uppercase",
                }}
              >
                {categoryLabel}
              </div>
            </div>
          </div>

          {/* KLASSISK KUPONGPERFORERING MED URKLIPP */}
          <div
            style={{
              width: "28px",
              height: "420px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "space-between",
              backgroundColor: palette.cardBg,
              position: "relative",
            }}
          >
            <div
              style={{
                width: "34px",
                height: "18px",
                borderBottomLeftRadius: "34px",
                borderBottomRightRadius: "34px",
                backgroundColor: "#ffffff",
                marginTop: "-2px",
              }}
            />
            <div
              style={{
                width: "2px",
                height: "340px",
                borderLeft: `3px dashed ${palette.accent}`,
              }}
            />
            <div
              style={{
                width: "34px",
                height: "18px",
                borderTopLeftRadius: "34px",
                borderTopRightRadius: "34px",
                backgroundColor: "#ffffff",
                marginBottom: "-2px",
              }}
            />
          </div>

          {/* HÖGER PANEL: Stark kontrast, stor rabatt, kod & tydlig CTA */}
          <div
            style={{
              width: "676px",
              height: "420px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              padding: "28px 36px 28px 24px",
              backgroundColor: palette.cardBg,
              color: palette.textPrimary,
            }}
          >
            {/* Översta raden: Kampanjtagg + Giltighetstid */}
            <div
              style={{
                display: "flex",
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                width: "100%",
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  backgroundColor: palette.accentSoft,
                  border: `1.5px solid ${palette.accent}`,
                  color: palette.accent,
                  borderRadius: "999px",
                  padding: "6px 16px",
                  fontSize: "15px",
                  fontWeight: 800,
                  letterSpacing: "1.4px",
                }}
              >
                {kickerLabel}
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  color: isExpiredOrInactive ? "#fb7185" : palette.textMuted,
                  fontSize: "14px",
                  fontWeight: 700,
                  letterSpacing: "0.8px",
                }}
              >
                {expiryText}
              </div>
            </div>

            {/* Mitten: Stor säljande rabattsiffra (minimal text!) */}
            <div
              style={{
                display: "flex",
                flexDirection: "row",
                alignItems: "flex-end",
                gap: "20px",
                marginTop: "6px",
              }}
            >
              <div
                style={{
                  fontSize: "130px",
                  fontWeight: 900,
                  lineHeight: 0.9,
                  letterSpacing: "-4px",
                  color: isExpiredOrInactive ? palette.textMuted : palette.accent,
                  display: "flex",
                }}
              >
                {tierPercent}%
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "flex-end",
                  paddingBottom: "10px",
                  gap: "10px",
                }}
              >
                <div
                  style={{
                    fontSize: "42px",
                    fontWeight: 900,
                    lineHeight: 1,
                    letterSpacing: "2px",
                    color: palette.textPrimary,
                  }}
                >
                  RABATT
                </div>
                <div
                  style={{
                    display: "flex",
                    alignItems: "center",
                    gap: "10px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      backgroundColor: palette.accent,
                      color: theme === "candlelight" || theme === "emerald_fresh" ? palette.ctaText : "#ffffff",
                      padding: "6px 14px",
                      borderRadius: "6px",
                      fontSize: "18px",
                      fontWeight: 800,
                    }}
                  >
                    −{deductionSek} KR I KASSAN
                  </div>
                  {minOrderSek > 0 && (
                    <div
                      style={{
                        display: "flex",
                        color: palette.textMuted,
                        fontSize: "14px",
                        fontWeight: 700,
                      }}
                    >
                      MIN. {Math.ceil(minOrderSek)} KR
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Nederst: Kodbricka + Stor klickbar CTA-knapp */}
            <div
              style={{
                display: "flex",
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "16px",
                width: "100%",
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  backgroundColor: palette.codeBg,
                  border: `2px dashed ${palette.codeBorder}`,
                  borderRadius: "10px",
                  padding: "10px 20px",
                }}
              >
                <div
                  style={{
                    fontSize: "11px",
                    fontWeight: 800,
                    letterSpacing: "1.6px",
                    color: palette.textMuted,
                  }}
                >
                  RABATTKOD
                </div>
                <div
                  style={{
                    fontSize: "26px",
                    fontWeight: 900,
                    letterSpacing: "2.4px",
                    color: palette.codeText,
                    marginTop: "2px",
                  }}
                >
                  {code}
                </div>
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "center",
                  backgroundColor: palette.ctaBg,
                  color: palette.ctaText,
                  borderRadius: "10px",
                  padding: "18px 28px",
                  fontSize: "19px",
                  fontWeight: 900,
                  letterSpacing: "1.2px",
                }}
              >
                {isExpiredOrInactive ? "SE NYA ERBJUDANDEN →" : "ANVÄND KUPONG →"}
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 460,
    }
  );

  response.headers.set(
    "Cache-Control",
    "public, max-age=60, s-maxage=60, stale-while-revalidate=300"
  );
  return response;
}
