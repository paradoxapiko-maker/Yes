"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Check, Copy, Loader2, RefreshCw, Sparkles } from "lucide-react";
import type { CouponTierPercent } from "@/lib/coupons";
import { useCartStore } from "@/store/cartStore";
import SparkleStarField from "./SparkleStarField";

const SCRATCH_TIERS: readonly CouponTierPercent[] = [
  25, 35, 45, 60, 70, 80, 95, 100,
];

interface ScratchReward {
  code: string;
  discountPercent: CouponTierPercent;
}

interface ScratchAndWinCardProps {
  onClaimed?: (reward: ScratchReward) => void;
}

/**
 * Interaktiv Scratch & Win-lott (Canvas metallic foil) för både mobil (touch)
 * och dator (mus) + tillgänglig snabbknapp. Visar enbart rabattprocenten.
 */
export default function ScratchAndWinCard({ onClaimed }: ScratchAndWinCardProps) {
  const { setAppliedCoupon } = useCartStore();
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const drawingRef = useRef(false);
  const scratchStrokesRef = useRef(0);
  const revealedRef = useRef(false);

  const [targetPercent, setTargetPercent] = useState<CouponTierPercent>(
    () => SCRATCH_TIERS[Math.floor(Math.random() * SCRATCH_TIERS.length)]
  );
  const [revealed, setRevealed] = useState(false);
  const [claiming, setClaiming] = useState(false);
  const [reward, setReward] = useState<ScratchReward | null>(null);
  const [copied, setCopied] = useState(false);
  const [progressPct, setProgressPct] = useState(0);

  const paintFoil = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const w = canvas.width;
    const h = canvas.height;
    ctx.globalCompositeOperation = "source-over";
    ctx.clearRect(0, 0, w, h);

    // Metallic champagne-gold & obsidian brushed foil gradient
    const grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, "#1c1917");
    grad.addColorStop(0.28, "#3f3729");
    grad.addColorStop(0.52, "#b58d42");
    grad.addColorStop(0.76, "#2c2620");
    grad.addColorStop(1, "#18181b");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, w, h);

    // Subtle geometric foil sheen stripes
    ctx.strokeStyle = "rgba(255, 236, 179, 0.16)";
    ctx.lineWidth = 2;
    for (let x = -h; x < w + h; x += 22) {
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + h * 0.65, h);
      ctx.stroke();
    }

    // Crisp invitation text printed on the scratch foil
    ctx.fillStyle = "#fef3c7";
    ctx.font = "800 13px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("SKRAPA HÄR FÖR ATT AVSLÖJA", w / 2, h / 2 - 6);
    ctx.fillStyle = "rgba(255,255,255,0.78)";
    ctx.font = "600 11px Arial, sans-serif";
    ctx.fillText("DIN HEMLIGA RABATTPROCENT", w / 2, h / 2 + 14);
  }, []);

  useEffect(() => {
    paintFoil();
  }, [paintFoil, targetPercent]);

  const claimScratchReward = useCallback(
    async (percent: CouponTierPercent) => {
      setClaiming(true);
      try {
        const res = await fetch("/api/coupons/claim", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            discountPercent: percent,
            campaignLabel: `SKRAPA & VINN · ${percent} % RABATT`,
            codePrefix: "VINN",
            offerUrl: "/products?sale=true",
            visualTheme: percent >= 70 ? "candlelight" : "emerald_fresh",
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
          const nextReward: ScratchReward = {
            code: data.coupon.code,
            discountPercent: data.coupon.discountPercent,
          };
          setReward(nextReward);
          onClaimed?.(nextReward);
        }
      } catch {
        // Behåll visad procent även vid nätverksfel
      } finally {
        setClaiming(false);
      }
    },
    [onClaimed, setAppliedCoupon]
  );

  const completeReveal = useCallback(() => {
    if (revealedRef.current) return;
    revealedRef.current = true;
    setRevealed(true);
    setProgressPct(100);
    void claimScratchReward(targetPercent);
  }, [claimScratchReward, targetPercent]);

  const scratchAt = (clientX: number, clientY: number) => {
    if (revealedRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (clientX - rect.left) * scaleX;
    const y = (clientY - rect.top) * scaleY;

    ctx.globalCompositeOperation = "destination-out";
    ctx.beginPath();
    ctx.arc(x, y, 24, 0, Math.PI * 2);
    ctx.fill();

    scratchStrokesRef.current += 1;
    if (scratchStrokesRef.current % 6 === 0) {
      const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
      let cleared = 0;
      const sampleStep = 16;
      const totalSamples = Math.floor(imageData.length / (4 * sampleStep));
      for (let i = 3; i < imageData.length; i += 4 * sampleStep) {
        if (imageData[i] < 128) cleared += 1;
      }
      const ratio = totalSamples > 0 ? Math.round((cleared / totalSamples) * 100) : 0;
      setProgressPct(ratio);
      if (ratio >= 38) {
        completeReveal();
      }
    }
  };

  const handleReset = () => {
    revealedRef.current = false;
    scratchStrokesRef.current = 0;
    setRevealed(false);
    setReward(null);
    setProgressPct(0);
    const nextTier =
      SCRATCH_TIERS[Math.floor(Math.random() * SCRATCH_TIERS.length)];
    setTargetPercent(nextTier);
  };

  const handleCopy = async () => {
    if (!reward) return;
    try {
      await navigator.clipboard.writeText(reward.code);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // ignore
    }
  };

  return (
    <div className="flex flex-col items-center">
      {/* Scratch Surface Container */}
      <div className="relative w-full max-w-[340px] h-[168px] rounded-[10px] overflow-hidden border border-[#d4a853]/60 bg-gradient-to-br from-[#141416] via-[#221d15] to-[#111111] shadow-[0_12px_28px_rgba(17,17,17,0.2)] select-none">
        <SparkleStarField variant="amber" dense />

        {/* Revealed Reward Underneath Foil */}
        <div className="relative z-10 flex h-full w-full flex-col items-center justify-center px-4 text-center text-white">
          <span className="text-[10px] font-bold uppercase tracking-[0.18em] text-[#f6d379]">
            DIN PERSONLIGA VINST
          </span>
          <div className="mt-1 flex items-baseline gap-1.5 nw-percent-pop">
            <span className="text-[48px] font-black leading-none tracking-tight text-white drop-shadow-[0_2px_12px_rgba(246,211,121,0.38)]">
              {targetPercent} %
            </span>
            <span className="text-[15px] font-extrabold uppercase tracking-[0.14em] text-[#f6d379]">
              RABATT
            </span>
          </div>
          {claiming ? (
            <span className="mt-2 inline-flex items-center gap-1.5 text-[11px] text-white/80">
              <Loader2 className="h-3.5 w-3.5 animate-spin text-[#f6d379]" />
              Aktiverar din kupong...
            </span>
          ) : reward ? (
            <span className="mt-2 rounded-[3px] border border-dashed border-[#f6d379]/70 bg-white/10 px-2.5 py-0.5 font-mono text-[12px] font-bold tracking-widest text-white">
              {reward.code}
            </span>
          ) : null}
        </div>

        {/* Interactive Canvas Foil Layer */}
        <canvas
          ref={canvasRef}
          width={340}
          height={168}
          onPointerDown={(e) => {
            drawingRef.current = true;
            e.currentTarget.setPointerCapture(e.pointerId);
            scratchAt(e.clientX, e.clientY);
          }}
          onPointerMove={(e) => {
            if (!drawingRef.current) return;
            scratchAt(e.clientX, e.clientY);
          }}
          onPointerUp={() => {
            drawingRef.current = false;
          }}
          onPointerCancel={() => {
            drawingRef.current = false;
          }}
          className={`absolute inset-0 z-20 h-full w-full touch-none cursor-pointer transition-opacity duration-500 ${
            revealed ? "opacity-0 pointer-events-none" : "opacity-100"
          }`}
        />
      </div>

      {/* Controls & Claimed Feedback */}
      <div className="mt-3.5 w-full max-w-[340px] space-y-2.5 text-center">
        {!revealed ? (
          <>
            <div className="flex items-center justify-between text-[11px] text-[#666666] px-0.5">
              <span>Dra med fingret eller muspekaren</span>
              <span className="font-semibold text-[#111111]">{progressPct}%</span>
            </div>
            <div className="h-1.5 w-full overflow-hidden rounded-full bg-[#ececec]">
              <div
                className="h-full rounded-full bg-gradient-to-r from-[#fa6338] to-[#d4a853] transition-all duration-150"
                style={{ width: `${Math.min(100, progressPct)}%` }}
              />
            </div>
            <button
              type="button"
              onClick={completeReveal}
              className="w-full h-[40px] rounded-[6px] bg-[#111111] hover:bg-black text-white text-[11.5px] font-bold uppercase tracking-[0.12em] transition-colors cursor-pointer shein-tap inline-flex items-center justify-center gap-1.5"
            >
              <Sparkles className="h-3.5 w-3.5 text-[#f6d379]" />
              Skrapa direkt
            </button>
          </>
        ) : (
          <div className="space-y-2.5 nw-popup-enter">
            {reward && (
              <div className="flex items-center justify-center gap-2">
                <button
                  type="button"
                  onClick={handleCopy}
                  className="inline-flex items-center gap-1.5 rounded-[5px] border border-[#222222] bg-white px-3 py-1.5 text-[11.5px] font-bold text-[#111111] hover:bg-[#f5f5f5] transition-colors cursor-pointer shein-tap"
                >
                  {copied ? (
                    <>
                      <Check className="h-3.5 w-3.5 text-[#007d49]" />
                      Kod kopierad
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" />
                      Kopiera kod
                    </>
                  )}
                </button>
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1 rounded-[5px] border border-[#e5e5e5] bg-[#fafafa] px-3 py-1.5 text-[11.5px] font-semibold text-[#555555] hover:text-[#111111] transition-colors cursor-pointer shein-tap"
                >
                  <RefreshCw className="h-3.5 w-3.5" />
                  Ny lott
                </button>
              </div>
            )}
            <Link
              href="/products?sale=true"
              className="flex w-full h-[40px] items-center justify-center rounded-[6px] bg-[#fa6338] hover:bg-[#e5532a] text-white text-[11.5px] font-bold uppercase tracking-[0.12em] transition-colors shein-tap"
            >
              Använd {targetPercent} % rabatt nu
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
