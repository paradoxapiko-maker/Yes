"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import type { Product } from "@/types";

/* ── Hjälpfunktion: svenskt färgnamn → CSS-färg ──────────────────── */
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
  return COLOR_MAP[name.toLowerCase()] ?? "#e5e7eb";
}

function isLight(hex: string): boolean {
  const c = hex.replace("#", "");
  const r = parseInt(c.slice(0, 2), 16);
  const g = parseInt(c.slice(2, 4), 16);
  const b = parseInt(c.slice(4, 6), 16);
  return (r * 299 + g * 587 + b * 114) / 1000 > 180;
}

/* ── Storlekar — härledda från varianternas size-fält ────────────── */
const SIZE_ORDER = ["XXS","XS","S","M","L","XL","XXL","2XL","3XL","36","37","38","39","40","41","42","43","44","45","46","One Size"];

interface ColorVariantsProps {
  variants: Product[];
  currentProductId: string;
  onSizeChange?: (size: string | null) => void;
  onColorChange?: (variantId: string) => void;
}

export default function ColorVariants({
  variants,
  currentProductId,
  onSizeChange,
  onColorChange,
}: ColorVariantsProps) {
  const [selectedSize, setSelectedSize] = useState<string | null>(null);

  if (!variants || variants.length === 0) return null;

  /* ── Färger: en rad per unik färg ───────────────────────────────── */
  // Deduplicera på färgnamn — håll bara första varianten per färg
  const colorMap = new Map<string, Product>();
  for (const v of variants) {
    const key = (v.color ?? "").toLowerCase();
    if (!colorMap.has(key)) colorMap.set(key, v);
  }
  const colorVariants = Array.from(colorMap.values());
  const hasColors = colorVariants.length > 1 || (colorVariants.length === 1 && colorVariants[0].color);

  /* ── Storlekar: unika storleksvärden sorterade ───────────────────── */
  const rawSizes = Array.from(new Set(variants.map(v => v.size).filter(Boolean) as string[]));
  const sizes = rawSizes.sort((a, b) => {
    const ia = SIZE_ORDER.indexOf(a);
    const ib = SIZE_ORDER.indexOf(b);
    if (ia === -1 && ib === -1) return a.localeCompare(b);
    if (ia === -1) return 1;
    if (ib === -1) return -1;
    return ia - ib;
  });
  const hasSizes = sizes.length > 0;

  /* ── Vilken variant är aktiv just nu ─────────────────────────────── */
  const activeVariant = variants.find(v => v.id === currentProductId) ?? variants[0];
  const activeColor = activeVariant.color;

  function handleSizeClick(size: string) {
    const next = size === selectedSize ? null : size;
    setSelectedSize(next);
    onSizeChange?.(next);
  }

  /* ── Kolla om en storlek är i lager för vald färg ────────────────── */
  function sizeInStock(size: string): boolean {
    const match = variants.find(
      v => v.size === size && (v.color ?? "").toLowerCase() === (activeColor ?? "").toLowerCase()
    );
    // Om ingen variant matchar färg+storlek, kolla bara storlek
    if (!match) {
      const anyMatch = variants.find(v => v.size === size);
      return anyMatch ? anyMatch.stock > 0 : false;
    }
    return match.stock > 0;
  }

  return (
    <div className="mb-6">

      {/* ── Färger ──────────────────────────────────────────────────── */}
      {hasColors && (
        <div className="mb-5 pb-5 border-b border-[#f0f0f0]">
          <div className="flex items-center gap-1.5 mb-3">
            <span className="text-xs font-semibold text-[#111] uppercase tracking-wider">Färg:</span>
            <span className="text-xs text-[#555]">{activeColor ?? "—"}</span>
          </div>

          <div className="flex flex-wrap gap-2">
            {colorVariants.map((variant) => {
              const css = colorToCss(variant.color);
              const light = isLight(css);
              const isActive = variant.id === currentProductId;
              const outOfStock = variant.stock === 0;

              return (
                <Link
                  key={variant.id}
                  href={`/products/${variant.slug}`}
                  title={variant.color ?? variant.name}
                  onClick={() => onColorChange?.(variant.id)}
                  className={`
                    relative flex items-center justify-center rounded-full transition-all duration-150
                    ${isActive
                      ? "ring-2 ring-offset-2 ring-[#e8485a] scale-110"
                      : "ring-1 ring-[#ddd] hover:ring-[#999] hover:scale-105"
                    }
                    ${outOfStock ? "opacity-40" : ""}
                  `}
                  style={{ width: 28, height: 28, backgroundColor: css, flexShrink: 0 }}
                >
                  {/* Aktiv bock */}
                  {isActive && (
                    <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
                      <polyline
                        points="2,6 5,9 10,3"
                        stroke={light ? "#111" : "#fff"}
                        strokeWidth="1.8"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  )}
                  {/* Genomstruken = slutsåld */}
                  {outOfStock && !isActive && (
                    <svg
                      className="absolute inset-0 w-full h-full"
                      viewBox="0 0 28 28"
                    >
                      <line x1="4" y1="4" x2="24" y2="24" stroke="#999" strokeWidth="1.5" />
                    </svg>
                  )}
                </Link>
              );
            })}
          </div>
        </div>
      )}

      {/* ── Storlekar ───────────────────────────────────────────────── */}
      {hasSizes && (
        <div>
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-1.5">
              <span className="text-xs font-semibold text-[#111] uppercase tracking-wider">Storlek:</span>
              {selectedSize && (
                <span className="text-xs text-[#555]">{selectedSize}</span>
              )}
            </div>
            <button className="text-[11px] text-[#e8485a] hover:underline">
              Storleksguide
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {sizes.map((size) => {
              const inStock = sizeInStock(size);
              const isSelected = size === selectedSize;

              return (
                <button
                  key={size}
                  onClick={() => handleSizeClick(size)}
                  disabled={!inStock}
                  className={`
                    relative min-w-[42px] h-9 px-2.5 text-xs font-medium rounded-md
                    transition-all duration-150 shadow-none outline-none
                    ${isSelected
                      ? "bg-[#e8485a] text-white"
                      : inStock
                        ? "bg-[#f4f4f5] text-[#111] hover:bg-[#e4e4e7]"
                        : "bg-[#fafafa] text-[#ccc] cursor-not-allowed"
                    }
                  `}
                >
                  {size}
                  {/* Genomstrykning för slutsålda */}
                  {!inStock && (
                    <span
                      className="absolute inset-0 flex items-center justify-center pointer-events-none"
                      aria-hidden
                    >
                      <svg className="w-full h-full absolute inset-0" viewBox="0 0 42 36">
                        <line x1="6" y1="30" x2="36" y2="6" stroke="#ddd" strokeWidth="1" />
                      </svg>
                    </span>
                  )}
                </button>
              );
            })}
          </div>

          {!selectedSize && hasSizes && (
            <p className="mt-2 text-[11px] text-[#e8485a]">Välj storlek</p>
          )}
        </div>
      )}
    </div>
  );
}
