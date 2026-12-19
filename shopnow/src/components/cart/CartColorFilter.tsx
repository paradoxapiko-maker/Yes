"use client";

/* ── Färgmappning: svenskt färgnamn → CSS-färg ──────────────────── */
const COLOR_MAP: Record<string, string> = {
  // Svenska
  svart: "#1a1a1a",
  vit: "#ffffff",
  vitt: "#ffffff",
  grå: "#9ca3af",
  "ljusgrå": "#d1d5db",
  "mörkgrå": "#4b5563",
  blå: "#3b82f6",
  marinblå: "#1e3a5f",
  marin: "#1e3a5f",
  ljusblå: "#93c5fd",
  röd: "#ef4444",
  rosa: "#f9a8d4",
  lila: "#a855f7",
  grön: "#22c55e",
  gul: "#facc15",
  orange: "#fb923c",
  brun: "#92400e",
  beige: "#e5d3b3",
  khaki: "#c3b17d",
  "mörkblå": "#1e3a8a",
  "ljusbrun": "#b08860",
  silver: "#c0c0c0",
  guld: "#d4a017",
  // Engelska fallbacks
  black: "#1a1a1a",
  white: "#ffffff",
  gray: "#9ca3af",
  grey: "#9ca3af",
  blue: "#3b82f6",
  red: "#ef4444",
  pink: "#f9a8d4",
  purple: "#a855f7",
  green: "#22c55e",
  yellow: "#facc15",
  brown: "#92400e",
  navy: "#1e3a5f",
};

function colorToCss(name: string | null): string {
  if (!name) return "#e5e7eb";
  return COLOR_MAP[name.trim().toLowerCase()] ?? "#e5e7eb";
}

function isLight(hex: string): boolean {
  const c = hex.replace("#", "");
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 180;
}

interface CartColorFilterProps {
  availableColors: Array<{ name: string; count: number }>;
  selectedColors: string[];
  onColorToggle: (color: string) => void;
  onClearFilters: () => void;
}

export default function CartColorFilter({
  availableColors,
  selectedColors,
  onColorToggle,
  onClearFilters,
}: CartColorFilterProps) {
  if (availableColors.length === 0) return null;

  const hasActiveFilters = selectedColors.length > 0;

  return (
    <div className="mb-3 rounded-[2px] bg-white px-4 py-3">
      <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-wide text-[#222222]">
            Filtrera efter färg
          </span>
          {hasActiveFilters && (
            <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#222222] px-1 text-[10px] font-bold text-white">
              {selectedColors.length}
            </span>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {availableColors.map(({ name, count }) => {
            const css = colorToCss(name);
            const light = isLight(css);
            const isSelected = selectedColors.includes(name);

            return (
              <button
                key={name}
                type="button"
                onClick={() => onColorToggle(name)}
                title={`${name} · ${count} i varukorg`}
                aria-label={`${name}, ${count} i varukorg`}
                aria-pressed={isSelected}
                className={`relative flex h-7 w-7 items-center justify-center rounded-full transition-all duration-150 cursor-pointer ${
                  isSelected
                    ? "scale-105 ring-2 ring-offset-2 ring-[#222222]"
                    : "ring-1 ring-[#d4d4d4] hover:scale-105 hover:ring-[#222222]"
                }`}
                style={{ backgroundColor: css }}
              >
                {isSelected && (
                  <svg width="12" height="12" viewBox="0 0 14 14" fill="none" aria-hidden="true">
                    <polyline
                      points="2,7 6,10 12,3"
                      stroke={light ? "#111" : "#fff"}
                      strokeWidth="2.2"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                )}
                <span
                  className={`absolute -right-1 -top-1 flex h-4 min-w-4 items-center justify-center rounded-full px-1 text-[9px] font-bold ${
                    isSelected ? "bg-[#222222] text-white" : "bg-[#f0f0f0] text-[#555]"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}

          {hasActiveFilters && (
            <button
              type="button"
              onClick={onClearFilters}
              className="ml-1 text-xs font-medium text-[#222222] underline hover:text-[#fa6338] cursor-pointer"
            >
              Rensa
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
