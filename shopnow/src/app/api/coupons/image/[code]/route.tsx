import { ImageResponse } from "next/og";
import { NextRequest } from "next/server";
import {
  getCouponByCode,
  normalizeToCouponTier,
  type CouponVisualTheme,
} from "@/lib/coupons";
import { getCouponCampaignProfileByTheme } from "@/lib/couponVisuals";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

interface CommercialAccent {
  primary: string;
  stripBg: string;
  stripAccent: string;
  stripText: string;
  border: string;
  pillBg: string;
  pillBorder: string;
  pillText: string;
}

/**
 * Varied, high-craft promotional retail palettes inspired by Temu & luxury editorial e-commerce:
 * Rich visual variation across coupon cards with luminous starlight accents.
 * Displays ONLY the discount percentage — never any SEK deduction amount.
 */
const ACCENTS: Record<CouponVisualTheme, CommercialAccent> = {
  candlelight: {
    primary: "#b45309",
    stripBg: "#181410",
    stripAccent: "#f5c96a",
    stripText: "#ffffff",
    border: "#292218",
    pillBg: "#fffbeb",
    pillBorder: "#f6d78b",
    pillText: "#92400e",
  },
  coral_flash: {
    primary: "#fa6338",
    stripBg: "#161618",
    stripAccent: "#ff8c66",
    stripText: "#ffffff",
    border: "#222222",
    pillBg: "#fff3ef",
    pillBorder: "#f7c5b6",
    pillText: "#c2410c",
  },
  crimson_drop: {
    primary: "#c81e1e",
    stripBg: "#26090d",
    stripAccent: "#fda4af",
    stripText: "#ffffff",
    border: "#3b1017",
    pillBg: "#fef2f2",
    pillBorder: "#fecaca",
    pillText: "#b91c1c",
  },
  noir_vip: {
    primary: "#111111",
    stripBg: "#0d0d10",
    stripAccent: "#e5c171",
    stripText: "#ffffff",
    border: "#18181b",
    pillBg: "#f5f5f4",
    pillBorder: "#d6d3d1",
    pillText: "#27272a",
  },
  emerald_fresh: {
    primary: "#047857",
    stripBg: "#07251d",
    stripAccent: "#6ee7b7",
    stripText: "#ffffff",
    border: "#0f3d30",
    pillBg: "#ecfdf5",
    pillBorder: "#a7f3d0",
    pillText: "#065f46",
  },
  amber_aurora: {
    primary: "#c2410c",
    stripBg: "#1f1209",
    stripAccent: "#fbbf24",
    stripText: "#ffffff",
    border: "#3b2313",
    pillBg: "#fff7ed",
    pillBorder: "#fed7aa",
    pillText: "#9a3412",
  },
};

function formatShortExpirySv(iso?: string | null): string {
  if (!iso) return "BEGRÄNSAD GILTIGHET";
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms)) return "BEGRÄNSAD GILTIGHET";
  const d = new Date(ms);
  const formatted = d.toLocaleString("sv-SE", {
    timeZone: "Europe/Stockholm",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  });
  return `GÄLLER T.O.M. ${formatted.toUpperCase()}`;
}

function formatLiveRemainingSv(
  iso: string | null | undefined,
  nowMs: number
): string | null {
  if (!iso) return null;
  const ms = Date.parse(iso);
  if (!Number.isFinite(ms) || ms <= nowMs) return null;
  const totalMinutes = Math.max(1, Math.floor((ms - nowMs) / 60000));
  const days = Math.floor(totalMinutes / (60 * 24));
  const hours = Math.floor((totalMinutes % (60 * 24)) / 60);
  const minutes = totalMinutes % 60;
  if (days > 0) return `${days}D ${hours}T KVAR`;
  if (hours > 0) return `${hours}T ${minutes}M KVAR`;
  return `${minutes} MIN KVAR`;
}

function toFastSatoriJpegUrl(url: string): string {
  const trimmed = url.trim();
  if (/\.aliyuncs\.com/i.test(trimmed) && !trimmed.includes("x-oss-process=")) {
    const sep = trimmed.includes("?") ? "&" : "?";
    return `${trimmed.replace(/^http:\/\//i, "https://")}${sep}x-oss-process=image/resize,w_640,m_lfit/format,jpg/quality,q_80`;
  }
  const amz = trimmed.match(
    /^(https?:\/\/m\.media-amazon\.com\/images\/I\/[A-Za-z0-9+_-]+)\.(jpe?g|png|webp)$/i
  );
  if (amz) {
    return `${amz[1].replace(/^http:\/\//i, "https://")}._AC_SL640_.jpg`;
  }
  return trimmed;
}

async function fetchImageAsDataUri(url?: string | null): Promise<string | null> {
  if (!url || !/^https?:\/\//i.test(url)) return null;
  if (url.includes("picsum.photos")) return null;

  const optimizedUrl = toFastSatoriJpegUrl(url);
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 3000);
  try {
    const res = await fetch(optimizedUrl, {
      signal: controller.signal,
      headers: { accept: "image/jpeg,image/png,*/*;q=0.5" },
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
    rawTheme === "emerald_fresh" ||
    rawTheme === "amber_aurora"
  ) {
    return rawTheme;
  }
  if (percent >= 80) return "amber_aurora";
  if (percent >= 50) return "crimson_drop";
  if (percent >= 30) return "coral_flash";
  if (percent >= 20) return "emerald_fresh";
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
  const nowMs = Date.now();

  // Hämta alltid live-data från databasen så uppdaterade villkor, status & sluttid visas direkt
  const dbCoupon = await getCouponByCode(code).catch(() => null);

  const rawPercent = dbCoupon
    ? dbCoupon.discount_percent
    : Number(sp.get("p") ?? 15);
  const tierPercent = normalizeToCouponTier(rawPercent);

  const theme = resolveTheme(dbCoupon?.visual_theme ?? sp.get("t"), tierPercent);
  const accent = ACCENTS[theme];
  const profile = getCouponCampaignProfileByTheme(theme);

  const categoryLabel = (
    dbCoupon?.category_label ||
    sp.get("cat") ||
    profile.categoryLabel
  )
    .trim()
    .toUpperCase()
    .slice(0, 28);

  const kickerLabel = (
    dbCoupon?.campaign_label ||
    sp.get("l") ||
    "MEDLEMSKUPONG"
  )
    .trim()
    .toUpperCase()
    .slice(0, 36);

  const expiresAt = dbCoupon?.expires_at ?? sp.get("exp") ?? null;
  const expiresMs = expiresAt ? Date.parse(expiresAt) : Number.NaN;
  const isExpiredByTime = Number.isFinite(expiresMs) && nowMs >= expiresMs;
  const isExpiredOrInactive = Boolean(
    isExpiredByTime ||
      (dbCoupon &&
        (dbCoupon.is_active !== 1 || dbCoupon.used_count >= dbCoupon.max_uses))
  );

  const liveRemaining = isExpiredOrInactive
    ? null
    : formatLiveRemainingSv(expiresAt, nowMs);
  const expiryText = isExpiredOrInactive
    ? "KAMPANJEN ÄR AVSLUTAD"
    : formatShortExpirySv(expiresAt);

  const minOrderSek = dbCoupon?.min_order_sek ?? 0;
  const customTerms = dbCoupon?.terms_text?.trim() || null;
  const categoryRestriction =
    dbCoupon?.restrict_to_category === 1 && (dbCoupon.category_label || dbCoupon.category_slug)
      ? `Gäller kategori: ${dbCoupon.category_label || dbCoupon.category_slug}`
      : null;

  let termsLine: string;
  if (isExpiredOrInactive) {
    termsLine =
      "Detta erbjudande är inte längre aktivt. Utforska aktuella kampanjer på noweste.com.";
  } else {
    const parts: string[] = [];
    if (minOrderSek > 0) {
      parts.push(`Min. ordervärde ${Math.ceil(minOrderSek)} kr`);
    }
    if (categoryRestriction) {
      parts.push(categoryRestriction);
    }
    if (customTerms) {
      parts.push(customTerms);
    } else {
      parts.push("Personlig rabattkupong · Gäller 1 gång · Aktiveras i kassan");
    }
    termsLine = parts.join(" · ").slice(0, 96);
  }

  const imageUrl = dbCoupon?.image_url || sp.get("img") || null;
  const photoDataUri = isExpiredOrInactive
    ? null
    : await fetchImageAsDataUri(imageUrl);

  const discountColor = isExpiredOrInactive ? "#8c8c8c" : accent.primary;
  const surfaceBg = isExpiredOrInactive ? "#f5f5f5" : "#ffffff";
  const ticketBorder = isExpiredOrInactive ? "#d9d9d9" : accent.border;
  const leftPercentFontSize = tierPercent >= 100 ? "96px" : "118px";
  const rightPercentFontSize = tierPercent >= 100 ? "94px" : "112px";

  const response = new ImageResponse(
    (
      <div
        style={{
          width: "1200px",
          height: "420px",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          backgroundColor: "#ffffff",
          padding: "10px",
          fontFamily: "sans-serif",
        }}
      >
        {/* Stilren SHEIN-inspirerad kommersiell kupongbiljett med skarpa hörn */}
        <div
          style={{
            width: "1180px",
            height: "400px",
            display: "flex",
            flexDirection: "row",
            backgroundColor: surfaceBg,
            border: `2px solid ${ticketBorder}`,
            position: "relative",
          }}
        >
          {/* VÄNSTER SEKTION: Redaktionell produktbild ELLER stram typografisk rabattplatta */}
          <div
            style={{
              width: "390px",
              height: "396px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              position: "relative",
              backgroundColor: isExpiredOrInactive ? "#e5e5e5" : accent.stripBg,
              overflow: "hidden",
            }}
          >
            {photoDataUri ? (
              <div
                style={{
                  width: "390px",
                  height: "396px",
                  display: "flex",
                  position: "relative",
                }}
              >
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img
                  src={photoDataUri}
                  alt={categoryLabel}
                  width={390}
                  height={396}
                  style={{
                    width: "390px",
                    height: "396px",
                    objectFit: "cover",
                  }}
                />
                {/* Skarp NOWESTE-etikett i övre vänstra hörnet */}
                <div
                  style={{
                    position: "absolute",
                    top: "18px",
                    left: "18px",
                    backgroundColor: "#111111",
                    color: "#ffffff",
                    padding: "7px 14px",
                    fontSize: "14px",
                    fontWeight: 900,
                    letterSpacing: "4px",
                    display: "flex",
                  }}
                >
                  NOWESTE
                </div>
                {/* Ren kategori-etikett i nederkant */}
                <div
                  style={{
                    position: "absolute",
                    left: "0px",
                    right: "0px",
                    bottom: "0px",
                    backgroundColor: "rgba(17,17,17,0.88)",
                    color: "#ffffff",
                    padding: "12px 18px",
                    fontSize: "14px",
                    fontWeight: 700,
                    letterSpacing: "1.8px",
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                  }}
                >
                  <span>{categoryLabel}</span>
                  <span>{tierPercent}%</span>
                </div>
              </div>
            ) : (
              <div
                style={{
                  width: "390px",
                  height: "396px",
                  display: "flex",
                  flexDirection: "column",
                  justifyContent: "space-between",
                  padding: "32px 30px",
                  backgroundColor: isExpiredOrInactive ? "#ececec" : accent.stripBg,
                  color: isExpiredOrInactive ? "#666666" : "#ffffff",
                  position: "relative",
                }}
              >
                {!isExpiredOrInactive && (
                  <svg
                    width="24"
                    height="24"
                    viewBox="0 0 24 24"
                    style={{ position: "absolute", top: "78px", right: "32px" }}
                  >
                    <path
                      d="M12 0L14.6 9.4L24 12L14.6 14.6L12 24L9.4 14.6L0 12L9.4 9.4L12 0Z"
                      fill={accent.stripAccent}
                    />
                  </svg>
                )}
                {!isExpiredOrInactive && (
                  <svg
                    width="14"
                    height="14"
                    viewBox="0 0 24 24"
                    style={{ position: "absolute", bottom: "94px", right: "54px" }}
                  >
                    <path
                      d="M12 0L14.6 9.4L24 12L14.6 14.6L12 24L9.4 14.6L0 12L9.4 9.4L12 0Z"
                      fill="#ffffff"
                      opacity="0.7"
                    />
                  </svg>
                )}
                <div
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    borderBottom: isExpiredOrInactive
                      ? "1px solid #d4d4d4"
                      : "1px solid rgba(255,255,255,0.16)",
                    paddingBottom: "16px",
                  }}
                >
                  <div
                    style={{
                      fontSize: "18px",
                      fontWeight: 900,
                      letterSpacing: "5px",
                      display: "flex",
                    }}
                  >
                    NOWESTE
                  </div>
                  <div
                    style={{
                      fontSize: "12px",
                      fontWeight: 700,
                      letterSpacing: "1.4px",
                      color: isExpiredOrInactive ? "#767676" : accent.stripAccent,
                      display: "flex",
                    }}
                  >
                    {isExpiredOrInactive ? "AVSLUTAD" : "KUPONG"}
                  </div>
                </div>

                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    alignItems: "flex-start",
                  }}
                >
                  <div
                    style={{
                      fontSize: leftPercentFontSize,
                      fontWeight: 900,
                      lineHeight: 0.9,
                      letterSpacing: "-4px",
                      color: isExpiredOrInactive ? "#888888" : "#ffffff",
                      display: "flex",
                    }}
                  >
                    {tierPercent}%
                  </div>
                  <div
                    style={{
                      marginTop: "10px",
                      fontSize: "24px",
                      fontWeight: 800,
                      letterSpacing: "5px",
                      color: isExpiredOrInactive ? "#767676" : accent.stripAccent,
                      display: "flex",
                    }}
                  >
                    RABATT
                  </div>
                </div>

                <div
                  style={{
                    fontSize: "13px",
                    fontWeight: 700,
                    letterSpacing: "1.6px",
                    color: isExpiredOrInactive ? "#767676" : "#e5e5e5",
                    borderTop: isExpiredOrInactive
                      ? "1px solid #d4d4d4"
                      : "1px solid rgba(255,255,255,0.16)",
                    paddingTop: "14px",
                    display: "flex",
                  }}
                >
                  {categoryLabel}
                </div>
              </div>
            )}
          </div>

          {/* KLASSISK PERFORERINGSMARKERING (DISKRET & EXAKT) */}
          <div
            style={{
              width: "24px",
              height: "396px",
              display: "flex",
              flexDirection: "column",
              alignItems: "center",
              justifyContent: "space-between",
              backgroundColor: surfaceBg,
            }}
          >
            <div
              style={{
                width: "22px",
                height: "12px",
                borderBottomLeftRadius: "22px",
                borderBottomRightRadius: "22px",
                backgroundColor: "#ffffff",
                borderBottom: `2px solid ${ticketBorder}`,
                borderLeft: `2px solid ${ticketBorder}`,
                borderRight: `2px solid ${ticketBorder}`,
                marginTop: "-2px",
              }}
            />
            <div
              style={{
                width: "1px",
                height: "340px",
                borderLeft: "2px dashed #cccccc",
              }}
            />
            <div
              style={{
                width: "22px",
                height: "12px",
                borderTopLeftRadius: "22px",
                borderTopRightRadius: "22px",
                backgroundColor: "#ffffff",
                borderTop: `2px solid ${ticketBorder}`,
                borderLeft: `2px solid ${ticketBorder}`,
                borderRight: `2px solid ${ticketBorder}`,
                marginBottom: "-2px",
              }}
            />
          </div>

          {/* HÖGER SEKTION: Stram, högkontrasterad kommersiell kuponginformation */}
          <div
            style={{
              width: "762px",
              height: "396px",
              display: "flex",
              flexDirection: "column",
              justifyContent: "space-between",
              padding: "30px 36px 28px 24px",
              backgroundColor: surfaceBg,
              color: "#111111",
            }}
          >
            {/* Övre rad: Kampanjetikett + Live kvarvarande tid / Status */}
            <div
              style={{
                display: "flex",
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                width: "100%",
                borderBottom: "1px solid #ececec",
                paddingBottom: "14px",
              }}
            >
              <div
                style={{
                  fontSize: "14px",
                  fontWeight: 800,
                  letterSpacing: "1.8px",
                  color: isExpiredOrInactive ? "#767676" : "#222222",
                  display: "flex",
                }}
              >
                {kickerLabel}
              </div>

              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  backgroundColor: isExpiredOrInactive
                    ? "#e5e5e5"
                    : liveRemaining
                      ? accent.pillBg
                      : "#f5f5f5",
                  border: isExpiredOrInactive
                    ? "1px solid #cccccc"
                    : liveRemaining
                      ? `1px solid ${accent.pillBorder}`
                      : "1px solid #e5e5e5",
                  color: isExpiredOrInactive
                    ? "#555555"
                    : liveRemaining
                      ? accent.pillText
                      : "#555555",
                  padding: "5px 12px",
                  fontSize: "13px",
                  fontWeight: 800,
                  letterSpacing: "1px",
                }}
              >
                {isExpiredOrInactive
                  ? "KAMPANJ AVSLUTAD"
                  : liveRemaining || expiryText}
              </div>
            </div>

            {/* Mitten: Tydlig rabattprocent + villkor */}
            <div
              style={{
                display: "flex",
                flexDirection: "column",
                justifyContent: "center",
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexDirection: "row",
                  alignItems: "baseline",
                  gap: "18px",
                }}
              >
                <div
                  style={{
                    fontSize: rightPercentFontSize,
                    fontWeight: 900,
                    lineHeight: 0.92,
                    letterSpacing: "-3px",
                    color: discountColor,
                    display: "flex",
                  }}
                >
                  {tierPercent}%
                </div>
                <div
                  style={{
                    display: "flex",
                    flexDirection: "column",
                    gap: "6px",
                  }}
                >
                  <div
                    style={{
                      fontSize: "38px",
                      fontWeight: 900,
                      lineHeight: 1,
                      letterSpacing: "2px",
                      color: isExpiredOrInactive ? "#767676" : "#111111",
                      display: "flex",
                    }}
                  >
                    RABATT
                  </div>
                  <div
                    style={{
                      fontSize: "15px",
                      fontWeight: 700,
                      letterSpacing: "0.8px",
                      color: "#666666",
                      display: "flex",
                    }}
                  >
                    {expiryText}
                  </div>
                </div>
              </div>

              <div
                style={{
                  marginTop: "14px",
                  fontSize: "15px",
                  fontWeight: 500,
                  color: "#555555",
                  display: "flex",
                }}
              >
                {termsLine}
              </div>
            </div>

            {/* Nedersta rad: Tydlig kodruta + skarp svart CTA-knapp */}
            <div
              style={{
                display: "flex",
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                gap: "18px",
                width: "100%",
              }}
            >
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  backgroundColor: isExpiredOrInactive ? "#efefef" : "#fafafa",
                  border: isExpiredOrInactive
                    ? "1.5px dashed #b5b5b5"
                    : "1.5px dashed #222222",
                  padding: "10px 20px",
                  minWidth: "330px",
                }}
              >
                <div
                  style={{
                    fontSize: "11px",
                    fontWeight: 700,
                    letterSpacing: "1.8px",
                    color: "#767676",
                    display: "flex",
                  }}
                >
                  RABATTKOD
                </div>
                <div
                  style={{
                    fontSize: "24px",
                    fontWeight: 900,
                    letterSpacing: "2.4px",
                    color: isExpiredOrInactive ? "#888888" : "#111111",
                    marginTop: "2px",
                    display: "flex",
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
                  backgroundColor: isExpiredOrInactive ? "#666666" : "#111111",
                  color: "#ffffff",
                  padding: "20px 30px",
                  fontSize: "17px",
                  fontWeight: 800,
                  letterSpacing: "1.6px",
                }}
              >
                {isExpiredOrInactive ? "SE NYA ERBJUDANDEN" : "ANVÄND KUPONG"}
              </div>
            </div>
          </div>
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 420,
    }
  );

  response.headers.set(
    "Cache-Control",
    isExpiredOrInactive
      ? "no-store, no-cache, must-revalidate, max-age=0"
      : "public, max-age=30, s-maxage=30, must-revalidate"
  );
  return response;
}
