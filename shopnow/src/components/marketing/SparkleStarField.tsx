"use client";

export type StarConstellationVariant =
  | "gold"
  | "coral"
  | "crimson"
  | "platinum"
  | "emerald"
  | "amber";

interface StarNode {
  top?: string;
  bottom?: string;
  left?: string;
  right?: string;
  size: number;
  animClass: "nw-star-float-a" | "nw-star-float-b" | "nw-star-float-c";
  delay: string;
  color: string;
  opacity?: number;
}

const CONSTELLATIONS: Record<StarConstellationVariant, readonly StarNode[]> = {
  gold: [
    { top: "8%", right: "10%", size: 15, animClass: "nw-star-float-a", delay: "0s", color: "#f6d379" },
    { top: "24%", right: "22%", size: 9, animClass: "nw-star-float-b", delay: "0.7s", color: "#fff3c4" },
    { bottom: "16%", left: "8%", size: 12, animClass: "nw-star-float-c", delay: "1.1s", color: "#e5b963" },
    { top: "14%", left: "14%", size: 8, animClass: "nw-star-float-b", delay: "1.8s", color: "#ffffff", opacity: 0.85 },
    { bottom: "24%", right: "12%", size: 10, animClass: "nw-star-float-a", delay: "0.4s", color: "#fde68a" },
  ],
  coral: [
    { top: "10%", left: "12%", size: 14, animClass: "nw-star-float-b", delay: "0.2s", color: "#ff9a76" },
    { top: "18%", right: "9%", size: 16, animClass: "nw-star-float-c", delay: "0.9s", color: "#ffd599" },
    { bottom: "20%", right: "18%", size: 10, animClass: "nw-star-float-a", delay: "1.4s", color: "#fa6338" },
    { bottom: "12%", left: "22%", size: 9, animClass: "nw-star-float-b", delay: "0.5s", color: "#ffe4d6" },
    { top: "48%", right: "6%", size: 8, animClass: "nw-star-float-a", delay: "1.9s", color: "#fbbf24" },
  ],
  crimson: [
    { top: "9%", right: "14%", size: 16, animClass: "nw-star-float-c", delay: "0.1s", color: "#fde68a" },
    { top: "30%", left: "9%", size: 11, animClass: "nw-star-float-a", delay: "0.8s", color: "#fda4af" },
    { bottom: "14%", right: "10%", size: 13, animClass: "nw-star-float-b", delay: "1.3s", color: "#ffffff" },
    { bottom: "26%", left: "16%", size: 8, animClass: "nw-star-float-c", delay: "1.7s", color: "#fbbf24" },
    { top: "16%", left: "34%", size: 8, animClass: "nw-star-float-a", delay: "0.4s", color: "#fecdd3" },
  ],
  platinum: [
    { top: "12%", right: "11%", size: 14, animClass: "nw-star-float-a", delay: "0.3s", color: "#f8fafc" },
    { top: "28%", right: "26%", size: 9, animClass: "nw-star-float-c", delay: "1.0s", color: "#e5c171" },
    { bottom: "18%", left: "10%", size: 13, animClass: "nw-star-float-b", delay: "0.6s", color: "#e2e8f0" },
    { top: "10%", left: "18%", size: 8, animClass: "nw-star-float-a", delay: "1.5s", color: "#fcd34d" },
    { bottom: "12%", right: "20%", size: 10, animClass: "nw-star-float-c", delay: "1.2s", color: "#ffffff" },
  ],
  emerald: [
    { top: "10%", right: "12%", size: 15, animClass: "nw-star-float-b", delay: "0.2s", color: "#6ee7b7" },
    { top: "22%", left: "10%", size: 11, animClass: "nw-star-float-c", delay: "0.9s", color: "#fde68a" },
    { bottom: "18%", right: "16%", size: 12, animClass: "nw-star-float-a", delay: "1.4s", color: "#a7f3d0" },
    { bottom: "14%", left: "24%", size: 8, animClass: "nw-star-float-b", delay: "0.6s", color: "#ffffff" },
    { top: "44%", right: "8%", size: 9, animClass: "nw-star-float-c", delay: "1.7s", color: "#fcd34d" },
  ],
  amber: [
    { top: "8%", left: "16%", size: 15, animClass: "nw-star-float-c", delay: "0.15s", color: "#fbbf24" },
    { top: "14%", right: "10%", size: 17, animClass: "nw-star-float-a", delay: "0.65s", color: "#fef08a" },
    { bottom: "22%", right: "14%", size: 11, animClass: "nw-star-float-b", delay: "1.2s", color: "#fdba74" },
    { bottom: "12%", left: "11%", size: 12, animClass: "nw-star-float-a", delay: "1.6s", color: "#ffffff" },
    { top: "46%", left: "6%", size: 8, animClass: "nw-star-float-b", delay: "0.9s", color: "#fde047" },
  ],
};

interface SparkleStarFieldProps {
  variant: StarConstellationVariant;
  dense?: boolean;
  className?: string;
}

/**
 * Ljussatta, glittrande fyruddiga stjärnor som rör sig mjukt uppåt och nedåt
 * runt erbjudande- och rabattkort med varierade koordinater och rörelsemönster.
 */
export default function SparkleStarField({
  variant,
  dense = false,
  className = "",
}: SparkleStarFieldProps) {
  const stars = CONSTELLATIONS[variant];
  const visibleStars = dense ? stars : stars.slice(0, 4);

  return (
    <div
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 overflow-hidden ${className}`}
    >
      {visibleStars.map((star, idx) => (
        <svg
          key={`${variant}-${idx}`}
          viewBox="0 0 24 24"
          width={star.size}
          height={star.size}
          fill="none"
          className={`absolute ${star.animClass}`}
          style={{
            top: star.top,
            bottom: star.bottom,
            left: star.left,
            right: star.right,
            animationDelay: star.delay,
            opacity: star.opacity ?? 0.95,
          }}
        >
          <path
            d="M12 0L14.3 9.7L24 12L14.3 14.3L12 24L9.7 14.3L0 12L9.7 9.7L12 0Z"
            fill={star.color}
          />
          <circle cx="12" cy="12" r="2.2" fill="#ffffff" fillOpacity="0.9" />
        </svg>
      ))}
    </div>
  );
}
