interface NowesteLogoProps {
  className?: string;
}

/**
 * Skräddarsydd geometrisk ordmärkeslogotyp för NOWESTE i SHEIN-stil:
 * versal geometrisk sans-serif med generöst teckenavstånd och jämna linjertjocklekar.
 * Ärver textfärg via currentColor (vit på svart datorheader, svart på vit mobilheader).
 */
export default function NowesteLogo({
  className = "h-6 w-auto",
}: NowesteLogoProps) {
  return (
    <svg
      viewBox="0 0 198 28"
      fill="currentColor"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Noweste"
    >
      {/* N */}
      <path d="M 2 26 V 2 H 5.8 L 17.2 19.2 V 2 H 21 V 26 H 17.2 L 5.8 8.8 V 26 Z" />

      {/* O */}
      <path
        fillRule="evenodd"
        d="M 42 1.8 A 12 12.2 0 1 0 42 26.2 A 12 12.2 0 1 0 42 1.8 Z M 42 5.6 A 8.2 8.4 0 1 1 42 22.4 A 8.2 8.4 0 1 1 42 5.6 Z"
      />

      {/* W */}
      <path d="M 63 2 H 67 L 71.2 19.6 L 75.2 6.2 H 78.8 L 82.8 19.6 L 87 2 H 91 L 84.9 26 H 81.1 L 77 12.5 L 72.9 26 H 69.1 Z" />

      {/* E */}
      <path d="M 100 2 H 116.5 V 5.7 H 103.8 V 12.1 H 114.5 V 15.7 H 103.8 V 22.3 H 116.5 V 26 H 100 Z" />

      {/* S */}
      <path d="M 142.3 6.2 C 140.4 3 137.8 1.8 134.2 1.8 C 129 1.8 126 4.6 126 8.3 C 126 12.2 128.6 13.9 133.5 15 L 135.8 15.5 C 138.8 16.2 139.8 17.3 139.8 19.3 C 139.8 21.4 137.8 22.7 134.6 22.7 C 131.6 22.7 129.6 21.4 128.6 19.2 L 125.3 20.9 C 126.8 24.3 130.1 26.2 134.6 26.2 C 140.3 26.2 143.7 23.3 143.7 19.1 C 143.7 15.1 141.1 13.2 136 12 L 133.7 11.5 C 130.9 10.9 129.9 9.9 129.9 8.2 C 129.9 6.4 131.6 5.3 134.3 5.3 C 136.8 5.3 138.4 6.3 139.3 8 Z" />

      {/* T */}
      <path d="M 152 2 H 171 V 5.7 H 163.4 V 26 H 159.6 V 5.7 H 152 Z" />

      {/* E */}
      <path d="M 179.5 2 H 196 V 5.7 H 183.3 V 12.1 H 194 V 15.7 H 183.3 V 22.3 H 196 V 26 H 179.5 Z" />
    </svg>
  );
}
