"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";

interface FooterColumn {
  title: string;
  links: Array<{ label: string; href: string }>;
}

/**
 * SHEIN-inspirerade fällbara mobilsektioner i sidfoten.
 * Jämn grid-template-rows-övergång, tydlig typografi och minst 48px tryckytor.
 */
export default function FooterMobileAccordions({
  columns,
}: {
  columns: FooterColumn[];
}) {
  const [openTitle, setOpenTitle] = useState<string | null>(null);

  return (
    <nav
      aria-label="Sidfotslänkar mobil"
      className="divide-y divide-[#ececec] border-y border-[#ececec] bg-white"
    >
      {columns.map((col) => {
        const isOpen = openTitle === col.title;
        return (
          <div key={col.title}>
            <button
              type="button"
              onClick={() => setOpenTitle(isOpen ? null : col.title)}
              aria-expanded={isOpen}
              className="w-full min-h-[50px] px-4 flex items-center justify-between gap-3 text-left cursor-pointer active:bg-[#f6f6f6] focus-visible:outline-none focus-visible:bg-[#f6f6f6] transition-colors"
            >
              <span className="text-[12px] font-bold uppercase tracking-[0.08em] text-[#111111]">
                {col.title}
              </span>
              <ChevronDown
                className={`w-[17px] h-[17px] shrink-0 text-[#666666] transition-transform duration-200 ${
                  isOpen ? "rotate-180 text-[#111111]" : ""
                }`}
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </button>

            <div className="shein-accordion-body" data-open={isOpen}>
              <div className="shein-accordion-inner">
                <ul className="px-4 pb-3 pt-1 space-y-0.5 bg-[#fafafa] border-t border-[#f2f2f2]">
                  {col.links.map((link) => (
                    <li key={link.href + link.label}>
                      <Link
                        href={link.href}
                        className="flex min-h-[38px] items-center text-[13px] text-[#4a4a4a] hover:text-[#111111] active:text-[#000000] transition-colors"
                      >
                        {link.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          </div>
        );
      })}
    </nav>
  );
}

