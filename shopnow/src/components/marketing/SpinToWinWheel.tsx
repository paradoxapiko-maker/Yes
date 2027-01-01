"use client";

import { useState } from "react";
import Link from "next/link";
import { Check, Copy, Loader2, RotateCw, Sparkles } from "lucide-react";
import type { CouponTierPercent } from "@/lib/coupons";
import { useCartStore } from "@/store/cartStore";
import SparkleStarField from "./SparkleStarField";

interface WheelSegment {
  percent: CouponTierPercent;
  fill: string;
  textColor: string;
  tag: string;
}

const WHEEL_SEGMENTS: readonly WheelSegment[] = [
  { percent: 20, fill: "#18181b", textColor: "#ffffff", tag: "BONUS" },
  { percent: 35, fill: "#fa6338", textColor: "#ffffff", tag: "FLASH" },
  { percent: 50, fill: "#1f2937", textColor: "#f6d379", tag: "SUPER" },
  { percent: 65, fill: "#b91c1c", textColor: "#ffffff", tag: "HOT" },
  { percent: 75, fill: "#111111", textColor: "#fde68a", tag: "VIP" },
  { percent: 85, fill: "#065f46", textColor: "#ffffff", tag: "TOP" },
  { percent: 95, fill: "#9a3412", textColor: "#fef08a", tag: "SÄLLSYNT" },
  { percent: 100, fill: "#d4a853", textColor: "#111111", tag: "MAX" },
];

interface ClaimedReward {
  code: string;
  discountPercent: CouponTierPercent;
}

interface SpinToWinWheelProps {
  onClaimed?: (reward: ClaimedReward) => void;
}

function polarToCartesian(cx: number, cy: number, r: number, angleDeg: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return {
    x: cx + r * Math.cos(rad),
    y: cy + r * Math.sin(rad),
  };
}

function describeSlice(
  cx: number,
  cy: number,
  r: number,
  startAngle: number,
  endAngle: number
): string {
  const start = polarToCartesian(cx, cy, r, endAngle);
  const end = polarToCartesian(cx, cy, r, startAngle);
  const largeArc = endAngle - startAngle <= 180 ? "0" : "1";
  return [
    `M ${cx} ${cy}`,
    `L ${start.x.toFixed(2)} ${start.y.toFixed(2)}`,
    `A ${r} ${r} 0 ${largeArc} 0 ${end.x.toFixed(2)} ${end.y.toFixed(2)}`,
    "Z",
  ].join(" ");
}

/**
 * Spin-to-Win lyckohjul (Temu-inspirerat med stilren editorial finish).
 * Visar enbart rabattprocenten — aldrig avdragsbelopp i kronor.
 */
export default function SpinToWinWheel({ onClaimed }: SpinToWinWheelProps) {
  const { setAppliedCoupon } = useCartStore();
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [wonSegment, setWonSegment] = useState<WheelSegment | null>(null);
  const [reward, setReward] = useState<ClaimedReward | null>(null);
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const segmentAngle = 360 / WHEEL_SEGMENTS.length;

  const handleSpin = () => {
    if (spinning || claiming) return;
    setError(null);
    setReward(null);
    setWonSegment(null);

    const targetIndex = Math.floor(Math.random() * WHEEL_SEGMENTS.length);
    const chosen = WHEEL_SEGMENTS[targetIndex];
    const centerOfSlice = targetIndex * segmentAngle + segmentAngle / 2;
    const desiredFinalMod = (360 - centerOfSlice) % 360;
    const currentMod = ((rotation % 360) + 360) % 360;
    const deltaToTarget = (desiredFinalMod - currentMod + 360) % 360;
    const jitter = (Math.random() - 0.5) * (segmentAngle * 0.45);
    const fullSpins = 5 * 360;
    const nextRotation = rotation + fullSpins + deltaToTarget + jitter;

    setSpinning(true);
    setRotation(nextRotation);

    window.setTimeout(async () => {
      setSpinning(false);
      setWonSegment(chosen);
      setClaiming(true);
      try {
        const res = await fetch("/api/coupons/claim", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            discountPercent: chosen.percent,
            campaignLabel: `LYCKOHJUL · ${chosen.percent} % RABATT`,
            codePrefix: "SPIN",
            offerUrl: "/products?sale=true",
            visualTheme: chosen.percent >= 75 ? "amber_aurora" : "coral_flash",
          }),
        });
        const data = await res.json();
        if (res.ok && data?.success && data.coupon) {
          setAppliedCoupon({
            code: data.coupon.code,
            discountPercent: data.coupon.discountPercent,
            maxDeductionSek: data.coupon.maxDeductionSek,
            deductedSek: data.coupon.deductedSek,
            expiresAt: data.coupon.expiresAt,
            campaignLabel: data.coupon.campaignLabel,
            categoryLabel: data.coupon.categoryLabel,
            minOrderSek: data.coupon.minOrderSek,
            offerUrl: data.coupon.offerUrl,
          });
          const claimed = {
            code: data.coupon.code as string,
            discountPercent: data.coupon.discountPercent as CouponTierPercent,
          };
          setReward(claimed);
          onClaimed?.(claimed);
        } else {
          setError("Kunde inte spara rabattkoden just nu. Prova att snurra igen.");
        }
      } catch {
        setError("Tillfälligt anslutningsfel. Försök gärna igen.");
      } finally {
        setClaiming(false);
      }
    }, 4300);
  };

  const handleCopy = async () => {
    if (!reward) return;
    try {
      await navigator.clipboard.writeText(reward.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignorera clipboard-fel
    }
  };

  return (
    <div className="relative flex flex-col items-center">
      <div className="relative flex items-center justify-center py-2">
        <SparkleStarField variant="gold" dense />

        {/* Top pointer */}
        <div
          aria-hidden="true"
          className={`absolute top-0 left-1/2 -translate-x-1/2 z-20 ${
            spinning ? "nw-pointer-spinning" : ""
          }`}
        >
          <svg width="26" height="30" viewBox="0 0 26 30" fill="none">
            <path
              d="M13 28L2 6C1.4 3.5 3.3 1 5.9 1H20.1C22.7 1 24.6 3.5 24 6L13 28Z"
              fill="#111111"
              stroke="#f6d379"
              strokeWidth="2"
            />
            <circle cx="13" cy="8.5" r="2.6" fill="#f6d379" />
          </svg>
        </div>

        {/* Outer glowing wheel chassis */}
        <div className="relative mt-3 h-[252px] w-[252px] sm:h-[280px] sm:w-[280px] rounded-full p-[6px] bg-gradient-to-br from-[#f6d379] via-[#1c1917] to-[#e5b963] shadow-[0_14px_34px_rgba(17,17,17,0.28)]">
          <div
            className="h-full w-full rounded-full overflow-hidden"
            style={{
              transform: `rotate(${rotation}deg)`,
              transition: spinning
                ? "transform 4.2s cubic-bezier(0.14, 0.85, 0.18, 1)"
                : "none",
              willChange: "transform",
            }}
          >
            <svg viewBox="0 0 260 260" className="h-full w-full">
              {WHEEL_SEGMENTS.map((seg, i) => {
                const start = i * segmentAngle;
                const end = start + segmentAngle;
                const mid = start + segmentAngle / 2;
                const textPos = polarToCartesian(130, 130, 88, mid);
                return (
                  <g key={seg.percent}>
                    <path
                      d={describeSlice(130, 130, 128, start, end)}
                      fill={seg.fill}
                      stroke="rgba(255,255,255,0.18)"
                      strokeWidth="1.2"
                    />
                    <g
                      transform={`translate(${textPos.x.toFixed(1)}, ${textPos.y.toFixed(1)}) rotate(${mid})`}
                    >
                      <text
                        x="0"
                        y="2"
                        textAnchor="middle"
                        fill={seg.textColor}
                        fontSize={seg.percent === 100 ? "15" : "17"}
                        fontWeight="900"
                        fontFamily="Arial, sans-serif"
                      >
                        {seg.percent}%
                      </text>
                      <text
                        x="0"
                        y="14"
                        textAnchor="middle"
                        fill={seg.textColor}
                        fillOpacity="0.82"
                        fontSize="7"
                        fontWeight="700"
                        letterSpacing="0.8"
                        fontFamily="Arial, sans-serif"
                      >
                        {seg.tag}
                      </text>
                    </g>
                  </g>
                );
              })}

              {/* Subtle golden rim bulbs */}
              {Array.from({ length: 16 }).map((_, idx) => {
                const pt = polarToCartesian(130, 130, 121, idx * 22.5);
                return (
                  <circle
                    key={idx}
                    cx={pt.x}
                    cy={pt.y}
                    r="2.4"
                    fill={idx % 2 === 0 ? "#fef08a" : "#ffffff"}
                    fillOpacity="0.9"
                  />
                );
              })}
            </svg>
          </div>

          {/* Center tactile spin button */}
          <button
            type="button"
            onClick={handleSpin}
            disabled={spinning || claiming}
            aria-label="Snurra lyckohjulet"
            className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 h-[64px] w-[64px] rounded-full bg-[#111111] border-[3px] border-[#f6d379] text-white flex flex-col items-center justify-center shadow-[0_6px_18px_rgba(0,0,0,0.4)] hover:bg-black transition-transform active:scale-95 cursor-pointer disabled:cursor-wait nw-glow-gold"
          >
            {spinning || claiming ? (
              <Loader2 className="h-5 w-5 text-[#f6d379] animate-spin" />
            ) : (
              <>
                <span className="text-[10px] font-black tracking-[0.14em] text-[#f6d379]">
                  SNURRA
                </span>
                <RotateCw className="h-3.5 w-3.5 mt-0.5 text-white" />
              </>
            )}
          </button>
        </div>
      </div>

      {/* Status / Result panel */}
      <div className="mt-4 w-full text-center">
        {reward && wonSegment ? (
          <div className="relative overflow-hidden rounded-[8px] border border-[#e5b963]/70 bg-gradient-to-br from-[#161514] via-[#1f1c18] to-[#111111] p-4 text-white nw-popup-enter nw-coupon-shimmer">
            <SparkleStarField variant="amber" />
            <div className="relative z-10">
              <div className="inline-flex items-center gap-1.5 rounded-full bg-[#f6d379]/15 border border-[#f6d379]/40 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.14em] text-[#f6d379]">
                <Sparkles className="h-3 w-3" />
                Grattis! Din rabatt är aktiverad
              </div>
              <p className="mt-2 text-[34px] font-black leading-none tracking-tight text-white nw-percent-pop">
                {reward.discountPercent} %{" "}
                <span className="text-[16px] font-extrabold text-[#f6d379] tracking-widest">
                  RABATT
                </span>
              </p>
              <div className="mt-3 flex items-center justify-center gap-2">
                <span className="rounded-[4px] border border-dashed border-[#f6d379]/70 bg-white/10 px-3 py-1 font-mono text-[13px] font-bold tracking-widest text-white">
                  {reward.code}
                </span>
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1 rounded-[4px] bg-white px-2.5 py-1.5 text-[11px] font-bold text-[#111111] hover:bg-[#f3f4f6] transition-colors cursor-pointer shein-tap"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#007d49]" />
                      Kopierad
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Kopiera
                    </>
                  )}
                </button>
              </div>
              <div className="mt-3 flex items-center justify-center gap-2">
                <Link
                  href="/products?sale=true"
                  className="inline-flex items-center justify-center rounded-[4px] bg-[#fa6338] hover:bg-[#e85329] px-4 py-2 text-[11.5px] font-bold uppercase tracking-wider text-white transition-colors shein-tap"
                >
                  Shoppa rekommenderade produkter
                </Link>
              </div>
            </div>
          </div>
        ) : (
          <div className="space-y-2.5">
            <p className="text-[12.5px] text-[#555555]">
              Snurra lyckohjulet och lås upp upp till{" "}
              <strong className="text-[#111111]">100 % rabatt</strong> direkt i kassan.
            </p>
            <button
              type="button"
              onClick={handleSpin}
              disabled={spinning || claiming}
              className="w-full h-[42px] rounded-[6px] bg-[#111111] hover:bg-black text-white text-[12px] font-bold uppercase tracking-[0.14em] transition-colors cursor-pointer disabled:opacity-60 shein-tap inline-flex items-center justify-center gap-2"
            >
              {spinning ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-[#f6d379]" />
                  Snurrar hjulet...
                </>
              ) : claiming ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-[#f6d379]" />
                  Aktiverar din kupong...
                </>
              ) : (
                <>
                  <Sparkles className="h-4 w-4 text-[#f6d379]" />
                  Snurra &amp; vinn rabatt
                </>
              )}
            </button>
            {error && (
              <p className="text-[11.5px] font-medium text-[#d92121]">{error}</p>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
