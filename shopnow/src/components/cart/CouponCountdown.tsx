"use client";

import { useEffect, useRef, useState } from "react";
import { Clock } from "lucide-react";

interface CouponCountdownProps {
  expiresAt?: string | null;
  tone?: "light" | "dark";
  onExpired?: () => void;
}

function pad2(n: number): string {
  return String(Math.max(0, Math.floor(n))).padStart(2, "0");
}

function computeRemainingSeconds(expiresAt?: string | null): number | null {
  if (!expiresAt) return null;
  const ms = Date.parse(expiresAt);
  if (!Number.isFinite(ms)) return null;
  return Math.max(0, Math.floor((ms - Date.now()) / 1000));
}

export default function CouponCountdown({
  expiresAt,
  tone = "light",
  onExpired,
}: CouponCountdownProps) {
  const [remainingSec, setRemainingSec] = useState<number | null>(() =>
    computeRemainingSeconds(expiresAt)
  );
  const expiredNotifiedRef = useRef(false);

  useEffect(() => {
    expiredNotifiedRef.current = false;

    const update = () => {
      const next = computeRemainingSeconds(expiresAt);
      setRemainingSec(next);
      if (next === 0 && !expiredNotifiedRef.current) {
        expiredNotifiedRef.current = true;
        onExpired?.();
      }
    };

    update();
    if (!expiresAt) return;
    const interval = window.setInterval(update, 1000);
    return () => window.clearInterval(interval);
  }, [expiresAt, onExpired]);

  if (remainingSec === null) return null;

  if (remainingSec <= 0) {
    return (
      <span
        className={`inline-flex items-center gap-1 text-[11px] font-semibold ${
          tone === "dark" ? "text-[#fca5a5]" : "text-[#c2410c]"
        }`}
      >
        <Clock className="h-3 w-3 shrink-0" strokeWidth={1.8} />
        Erbjudandet har löpt ut
      </span>
    );
  }

  const days = Math.floor(remainingSec / 86400);
  const hours = Math.floor((remainingSec % 86400) / 3600);
  const minutes = Math.floor((remainingSec % 3600) / 60);
  const seconds = remainingSec % 60;
  const isUrgent = remainingSec < 3600;

  const tileClass =
    tone === "dark"
      ? "inline-block bg-white/15 px-1 py-0.5 font-mono text-[10.5px] font-bold text-white leading-none tabular-nums"
      : isUrgent
        ? "inline-block bg-[#d92121] px-1 py-0.5 font-mono text-[10.5px] font-bold text-white leading-none tabular-nums"
        : "inline-block bg-[#111111] px-1 py-0.5 font-mono text-[10.5px] font-bold text-white leading-none tabular-nums";

  const sepClass =
    tone === "dark"
      ? "text-white/60 font-bold text-[10px]"
      : "text-[#666666] font-bold text-[10px]";

  const labelClass =
    tone === "dark"
      ? "text-[10.5px] text-white/75"
      : "text-[10.5px] text-[#666666]";

  return (
    <span className="inline-flex items-center gap-1 flex-wrap">
      <Clock
        className={`h-3 w-3 shrink-0 ${
          tone === "dark"
            ? "text-[#fa6338]"
            : isUrgent
              ? "text-[#d92121]"
              : "text-[#111111]"
        }`}
        strokeWidth={1.8}
      />
      <span className={labelClass}>Gäller i</span>
      <span className="inline-flex items-center gap-0.5">
        {days > 0 && (
          <>
            <span className={tileClass}>{days}d</span>
            <span className={sepClass}>:</span>
          </>
        )}
        <span className={tileClass}>{pad2(hours)}t</span>
        <span className={sepClass}>:</span>
        <span className={tileClass}>{pad2(minutes)}m</span>
        <span className={sepClass}>:</span>
        <span key={seconds} className={`${tileClass} nw-countdown-tick`}>
          {pad2(seconds)}s
        </span>
      </span>
    </span>
  );
}
