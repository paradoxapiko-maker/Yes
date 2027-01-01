"use client";

import Image from "next/image";
import Link from "next/link";
import { useRef, useEffect } from "react";
import {
  SHEIN_CIRCLE_COUNTER_ROTATE,
  SHEIN_CIRCLE_SHAPE_STYLE,
} from "@/lib/categoryTiles";
import type { Category } from "@/types";

interface MegaMenuProps {
  categories: Category[];
  isOpen: boolean;
  onClose: () => void;
}

/*
 * Shein-proportioner:
 *  - Cirkel: 60 × 60 px
 *  - Gap mellan cirklar: 20 px
 *  - Etikett: 11 px, max 2 rader, centrerad
 *  - Panelhöjd: kompakt, ~140 px synlig yta
 *  - Full bredd under hela navbaren (position: fixed, top = navbarhöjd)
 */
export default function MegaMenu({ categories, isOpen, onClose }: MegaMenuProps) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onDown = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) onClose();
    };
    if (isOpen) {
      document.addEventListener("mousedown", onDown);
      return () => document.removeEventListener("mousedown", onDown);
    }
  }, [isOpen, onClose]);

  if (!isOpen || categories.length === 0) return null;

  return (
    <div
      ref={ref}
      /* Full-width panel direkt under navbaren */
      className="w-full bg-white border-t border-b border-[#e5e7eb] shadow-md"
    >
      <div className="max-w-[1400px] mx-auto px-6 py-5">

        {/* ── Rubrik ── */}
        <p className="text-[11px] font-semibold text-[#999] uppercase tracking-widest mb-4">
          Kategorier
        </p>

        {/* ── Cirkelrad ── */}
        <div
          className="flex items-start flex-wrap"
          style={{ gap: "20px" }}
        >
          {categories.map((cat) => (
            <Link
              key={cat.id}
              href={`/category/${cat.slug}`}
              onClick={onClose}
              /* Varje item är 60 px brett = cirkelns bredd */
              className="group flex flex-col items-center"
              style={{ width: 60 }}
            >
              {/* SHEIN-cirkel 60 × 60 */}
              <div
                className="relative overflow-hidden"
                style={{
                  ...SHEIN_CIRCLE_SHAPE_STYLE,
                  width: 60,
                  height: 60,
                  flexShrink: 0,
                }}
              >
                <span
                  className="absolute inset-0 block"
                  style={SHEIN_CIRCLE_COUNTER_ROTATE}
                >
                  {cat.image ? (
                    <Image
                      src={cat.image}
                      alt={cat.name}
                      fill
                      loading="lazy"
                      sizes="60px"
                      className="object-cover"
                    />
                  ) : (
                    <span className="absolute inset-0 flex items-center justify-center text-xl select-none">
                      {cat.icon ?? "📦"}
                    </span>
                  )}
                </span>
              </div>

              {/* Etikett under cirkeln */}
              <span
                className="mt-[6px] text-center text-[#333] group-hover:text-[#e8485a] transition-colors line-clamp-2 leading-[1.3]"
                style={{ fontSize: 11, width: 60 }}
              >
                {cat.name}
              </span>
            </Link>
          ))}

          {/* "Visa alla"-cirkel sist */}
          <Link
            href="/categories"
            onClick={onClose}
            className="group flex flex-col items-center"
            style={{ width: 60 }}
          >
            <div
              className="relative overflow-hidden rounded-full bg-[#f5f5f5] ring-[1.5px] ring-transparent group-hover:ring-[#e8485a] transition-all duration-200 flex items-center justify-center"
              style={{ width: 60, height: 60, flexShrink: 0 }}
            >
              {/* Enkel pil-ikon */}
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
                className="text-[#aaa] group-hover:text-[#e8485a] transition-colors"
              >
                <path d="M5 12h14M13 6l6 6-6 6" />
              </svg>
            </div>
            <span
              className="mt-[6px] text-center text-[#333] group-hover:text-[#e8485a] transition-colors leading-[1.3]"
              style={{ fontSize: 11, width: 60 }}
            >
              Visa alla
            </span>
          </Link>
        </div>

      </div>
    </div>
  );
}
