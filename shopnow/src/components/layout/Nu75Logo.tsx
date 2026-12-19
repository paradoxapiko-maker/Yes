interface Nu75LogoProps {
  className?: string;
}

/**
 * Skräddarsydd geometrisk ordmärkeslogotyp för NU75 i SHEIN-stil:
 * versal geometrisk sans-serif med generöst teckenavstånd och jämna linjertjocklekar.
 * Ärver textfärg via currentColor (vit på svart datorheader, svart på vit mobilheader).
 */
export default function Nu75Logo({ className = "h-6 w-auto" }: Nu75LogoProps) {
  return (
    <svg
      viewBox="0 0 123 28"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="NU75"
    >
      {/* N */}
      <path d="M 2 26 V 2 H 6.5 L 18.8 19.6 V 2 H 23 V 26 H 18.5 L 6.2 8.4 V 26 Z" />

      {/* U */}
      <path d="M 37 2 H 41.2 V 16 A 5.8 5.8 0 0 0 52.8 16 V 2 H 57 V 16 A 10 10 0 0 1 37 16 Z" />

      {/* 7 */}
      <path d="M 71 2 H 89 V 5.8 L 78.2 26 H 73.4 L 84 6 H 71 Z" />

      {/* 5 */}
      <path d="M 104.5 2 H 120 V 5.9 H 108.4 L 107.9 11.1 C 109.2 10.4 110.7 10.1 112.3 10.1 C 117.3 10.1 120.8 13.3 120.8 18.0 C 120.8 23.0 117.1 26.3 111.7 26.3 C 107.6 26.3 104.5 24.4 103.2 21.4 L 106.9 19.6 C 107.7 21.5 109.5 22.6 111.7 22.6 C 114.7 22.6 116.6 20.8 116.6 18.1 C 116.6 15.4 114.7 13.7 111.6 13.7 C 109.8 13.7 108.3 14.3 107.3 15.4 L 103.8 14.3 Z" />
    </svg>
  );
}
