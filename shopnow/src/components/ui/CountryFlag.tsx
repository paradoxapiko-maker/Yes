import type { CountryCode } from "@/lib/locales";

interface CountryFlagProps {
  country: CountryCode;
  className?: string;
}

/**
 * Crisp inline SVG country flags so flags render reliably across Windows,
 * macOS, iOS, and Android (where flag emojis often fall back to 2-letter codes).
 */
export default function CountryFlag({
  country,
  className = "w-[20px] h-[14px]",
}: CountryFlagProps) {
  return (
    <span
      className={`inline-flex shrink-0 overflow-hidden rounded-[2px] ring-1 ring-black/10 ${className}`}
      aria-hidden="true"
    >
      {country === "SE" && (
        <svg viewBox="0 0 16 10" className="w-full h-full">
          <rect width="16" height="10" fill="#006AA7" />
          <rect x="5" width="2" height="10" fill="#FECC00" />
          <rect y="4" width="16" height="2" fill="#FECC00" />
        </svg>
      )}

      {country === "NO" && (
        <svg viewBox="0 0 22 16" className="w-full h-full">
          <rect width="22" height="16" fill="#BA0C2F" />
          <rect x="6" width="4" height="16" fill="#FFFFFF" />
          <rect y="6" width="22" height="4" fill="#FFFFFF" />
          <rect x="7" width="2" height="16" fill="#00205B" />
          <rect y="7" width="22" height="2" fill="#00205B" />
        </svg>
      )}

      {country === "DK" && (
        <svg viewBox="0 0 22 16" className="w-full h-full">
          <rect width="22" height="16" fill="#C8102E" />
          <rect x="6" width="2.5" height="16" fill="#FFFFFF" />
          <rect y="6.75" width="22" height="2.5" fill="#FFFFFF" />
        </svg>
      )}

      {country === "FI" && (
        <svg viewBox="0 0 18 11" className="w-full h-full">
          <rect width="18" height="11" fill="#FFFFFF" />
          <rect x="5" width="3" height="11" fill="#003580" />
          <rect y="4" width="18" height="3" fill="#003580" />
        </svg>
      )}

      {country === "US" && (
        <svg viewBox="0 0 19 10" className="w-full h-full">
          <rect width="19" height="10" fill="#B22234" />
          <g fill="#FFFFFF">
            <rect y="0.77" width="19" height="0.77" />
            <rect y="2.31" width="19" height="0.77" />
            <rect y="3.85" width="19" height="0.77" />
            <rect y="5.38" width="19" height="0.77" />
            <rect y="6.92" width="19" height="0.77" />
            <rect y="8.46" width="19" height="0.77" />
          </g>
          <rect width="7.6" height="5.38" fill="#3C3B6E" />
          <g fill="#FFFFFF">
            <circle cx="1.3" cy="1.1" r="0.35" />
            <circle cx="3.1" cy="1.1" r="0.35" />
            <circle cx="4.9" cy="1.1" r="0.35" />
            <circle cx="6.5" cy="1.1" r="0.35" />
            <circle cx="2.2" cy="2.1" r="0.35" />
            <circle cx="4.0" cy="2.1" r="0.35" />
            <circle cx="5.7" cy="2.1" r="0.35" />
            <circle cx="1.3" cy="3.1" r="0.35" />
            <circle cx="3.1" cy="3.1" r="0.35" />
            <circle cx="4.9" cy="3.1" r="0.35" />
            <circle cx="6.5" cy="3.1" r="0.35" />
            <circle cx="2.2" cy="4.2" r="0.35" />
            <circle cx="4.0" cy="4.2" r="0.35" />
            <circle cx="5.7" cy="4.2" r="0.35" />
          </g>
        </svg>
      )}

      {country === "GB" && (
        <svg viewBox="0 0 60 30" className="w-full h-full">
          <rect width="60" height="30" fill="#012169" />
          <path d="M0,0 L60,30 M60,0 L0,30" stroke="#FFFFFF" strokeWidth="6" />
          <path d="M0,0 L60,30 M60,0 L0,30" stroke="#C8102E" strokeWidth="2.5" />
          <path d="M30,0 V30 M0,15 H60" stroke="#FFFFFF" strokeWidth="10" />
          <path d="M30,0 V30 M0,15 H60" stroke="#C8102E" strokeWidth="6" />
        </svg>
      )}

      {country === "DE" && (
        <svg viewBox="0 0 5 3" className="w-full h-full">
          <rect width="5" height="1" y="0" fill="#000000" />
          <rect width="5" height="1" y="1" fill="#DD0000" />
          <rect width="5" height="1" y="2" fill="#FFCE00" />
        </svg>
      )}

      {country === "FR" && (
        <svg viewBox="0 0 3 2" className="w-full h-full">
          <rect width="1" height="2" x="0" fill="#002395" />
          <rect width="1" height="2" x="1" fill="#FFFFFF" />
          <rect width="1" height="2" x="2" fill="#ED2939" />
        </svg>
      )}

      {country === "ES" && (
        <svg viewBox="0 0 3 2" className="w-full h-full">
          <rect width="3" height="2" fill="#AA151B" />
          <rect width="3" height="1" y="0.5" fill="#F1BF00" />
        </svg>
      )}

      {country === "NL" && (
        <svg viewBox="0 0 9 6" className="w-full h-full">
          <rect width="9" height="2" y="0" fill="#AE1C28" />
          <rect width="9" height="2" y="2" fill="#FFFFFF" />
          <rect width="9" height="2" y="4" fill="#21468B" />
        </svg>
      )}

      {country === "PL" && (
        <svg viewBox="0 0 16 10" className="w-full h-full">
          <rect width="16" height="5" y="0" fill="#FFFFFF" />
          <rect width="16" height="5" y="5" fill="#DC143C" />
        </svg>
      )}
    </span>
  );
}
