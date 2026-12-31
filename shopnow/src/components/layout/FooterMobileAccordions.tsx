"use client";

import { useState } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";

interface FooterColumn {
  title: string;
  links: Array<{ label: string; href: string }>;
}

/**
 * SHEIN.se-style collapsible mobile footer accordion sections.
 * Smooth CSS grid-template-rows animation with full-width 48px touch targets.
 */
export default function FooterMobileAccordions({
  columns,
}: {
  columns: FooterColumn[];
}) {
  const [openTitle, setOpenTitle] = useState<string | null>(null);

  return (
    <nav aria-label="Sidfotslänkar mobil" className="divide-y divide-[#efefef] border-b border-[#efefef]">
      {columns.map((col) => {
        const isOpen = openTitle === col.title;
        return (
          <div key={col.title}>
            <button
              type="button"
              onClick={() => setOpenTitle(isOpen ? null : col.title)}
              aria-expanded={isOpen}
              className="w-full min-h-[46px] px-4 flex items-center justify-between text-left cursor-pointer active:bg-[#f6f6f6] transition-colors"
            >
              <span className="text-[12px] font-bold uppercase tracking-[0.04em] text-[#222222]">
                {col.title}
              </span>
              <ChevronDown
                className={`w-4 h-4 text-[#767676] transition-transform duration-200 ${
                  isOpen ? "rotate-180 text-[#222222]" : ""
                }`}
                strokeWidth={1.8}
                aria-hidden="true"
              />
            </button>

            <div className="shein-accordion-body" data-open={isOpen}>
              <div className="shein-accordion-inner">
                <ul className="px-4 pb-3 pt-0.5 space-y-1 bg-[#fafafa]">
                  {col.links.map((link) => (
                    <li key={link.href + link.label}>
                      <Link
                        href={link.href}
                        className="block py-1.5 text-[12px] text-[#555555] active:text-[#000000]"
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
