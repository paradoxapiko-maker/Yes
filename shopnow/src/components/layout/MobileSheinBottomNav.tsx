"use client";

import Link from "next/link";
import { useLocale } from "@/store/localeStore";

interface MobileSheinBottomNavProps {
  pathname: string;
  displayCount: number;
  onAccountClick: () => void;
}

const ACTIVE_PINK = "#e21882";
const INACTIVE_GRAY = "#555555";

function ShopIcon({ active }: { active: boolean }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="w-[24px] h-[24px]"
    >
      <path
        d="M4.2 10.6L12 4.2l7.8 6.4v8.7a.9.9 0 0 1-.9.9H5.1a.9.9 0 0 1-.9-.9v-8.7z"
        fill={active ? ACTIVE_PINK : "none"}
        stroke={active ? ACTIVE_PINK : INACTIVE_GRAY}
        strokeWidth="1.65"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CategoryIcon({ active }: { active: boolean }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="w-[24px] h-[24px]"
    >
      {/* Three left menu lines */}
      <path
        d="M2.5 7.2h4.2M2.5 11.8h3.4M2.5 16.4h6.2"
        stroke={active ? ACTIVE_PINK : INACTIVE_GRAY}
        strokeWidth="1.75"
        strokeLinecap="round"
      />
      {/* Magnifying glass lens */}
      <circle
        cx="14.5"
        cy="10.4"
        r="5.6"
        fill={active ? ACTIVE_PINK : "none"}
        stroke={active ? ACTIVE_PINK : INACTIVE_GRAY}
        strokeWidth="1.65"
      />
      {/* Subtle white highlight arc inside active magenta lens (SHEIN style) */}
      {active && (
        <path
          d="M15.8 7.5a2.9 2.9 0 0 1 1.7 2.2"
          stroke="#ffffff"
          strokeWidth="1.4"
          strokeLinecap="round"
        />
      )}
      {/* Magnifying glass handle */}
      <path
        d="M18.1 15.1l2.7 3.8"
        stroke={active ? ACTIVE_PINK : INACTIVE_GRAY}
        strokeWidth="1.75"
        strokeLinecap="round"
      />
    </svg>
  );
}

function TrendsIcon({ active }: { active: boolean }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="w-[24px] h-[24px]"
    >
      <path
        d="M6.4 19.6c3.8-.8 7.6-3.3 9.7-7.1l2.6 1.5L17.3 4.6l-8.1 4.6 2.5 1.4c-1.4 3.4-3.3 6.4-5.3 9z"
        fill={active ? ACTIVE_PINK : "none"}
        stroke={active ? ACTIVE_PINK : INACTIVE_GRAY}
        strokeWidth="1.65"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CartIcon({ active }: { active: boolean }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="w-[24px] h-[24px]"
    >
      <path
        d="M12.5 22H10C6.70017 22 5.05025 22 4.02513 20.9749C3 19.9497 3 18.2998 3 15V11C3 9.11438 3 8.17157 3.58579 7.58579C4.17157 7 5.11438 7 7 7H15C16.8856 7 17.8284 7 18.4142 7.58579C19 8.17157 19 9.11438 19 11V13"
        stroke={active ? ACTIVE_PINK : INACTIVE_GRAY}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M15 9.5C15 5.63401 13.2091 2 11 2C8.79086 2 7 5.63401 7 9.5"
        stroke={active ? ACTIVE_PINK : INACTIVE_GRAY}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14 17.8333C14 19.8824 17.5 22 17.5 22C17.5 22 21 19.8824 21 17.8333C21 16.8208 20.2632 16 19.25 16C18.725 16 18.2 16.1765 17.5 16.8824C16.8 16.1765 16.275 16 15.75 16C14.7368 16 14 16.8208 14 17.8333Z"
        fill={active ? ACTIVE_PINK : "none"}
        stroke={active ? ACTIVE_PINK : INACTIVE_GRAY}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function MeIcon({ active }: { active: boolean }) {
  return (
    <svg
      width="24"
      height="24"
      viewBox="0 0 24 24"
      fill="none"
      aria-hidden="true"
      className="w-[24px] h-[24px]"
    >
      <path
        d="M17 8.5C17 5.73858 14.7614 3.5 12 3.5C9.23858 3.5 7 5.73858 7 8.5C7 11.2614 9.23858 13.5 12 13.5C14.7614 13.5 17 11.2614 17 8.5Z"
        fill={active ? ACTIVE_PINK : "none"}
        stroke={active ? ACTIVE_PINK : INACTIVE_GRAY}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M19 20.5C19 16.634 15.866 13.5 12 13.5C8.13401 13.5 5 16.634 5 20.5"
        stroke={active ? ACTIVE_PINK : INACTIVE_GRAY}
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

/**
 * Mobile-only fixed bottom navigation bar modeled pixel-for-pixel on SHEIN.com.
 * - 5 evenly spaced tabs: Hem, Kategorier, Trender, Varukorg, Konto
 * - Inactive: #555555 crisp outline icons & labels
 * - Active: #e21882 SHEIN magenta filled icons & labels
 * - Cart counter: #e9431d orange-red circular badge overlapping top-right of cart
 */
export default function MobileSheinBottomNav({
  pathname,
  displayCount,
  onAccountClick,
}: MobileSheinBottomNavProps) {
  const { t } = useLocale();
  const isHome = pathname === "/";
  const isCategory =
    pathname.startsWith("/kategorier") ||
    pathname.startsWith("/categories") ||
    pathname.startsWith("/category");
  const isTrends = pathname === "/products";
  const isCart = pathname === "/cart";
  const isMe =
    pathname.startsWith("/konto") ||
    pathname.startsWith("/account") ||
    pathname.startsWith("/auth");

  return (
    <nav
      aria-label="Mobilnavigering"
      className="md:hidden fixed bottom-0 inset-x-0 z-50 bg-white border-t border-[#efefef] grid grid-cols-5 h-[56px] pb-[env(safe-area-inset-bottom)]"
    >
      <Link
        href="/"
        className={`flex flex-col items-center justify-center shein-tap ${
          isHome ? "text-[#e21882]" : "text-[#555555]"
        }`}
      >
        <ShopIcon active={isHome} />
        <span className="mt-[3px] text-[11px] font-normal leading-none tracking-[-0.01em]">
          {t.home}
        </span>
      </Link>

      <Link
        href="/kategorier"
        className={`flex flex-col items-center justify-center shein-tap ${
          isCategory ? "text-[#e21882]" : "text-[#555555]"
        }`}
      >
        <CategoryIcon active={isCategory} />
        <span className="mt-[3px] text-[11px] font-normal leading-none tracking-[-0.01em]">
          {t.categories}
        </span>
      </Link>

      <Link
        href="/products?sort=new"
        className={`flex flex-col items-center justify-center shein-tap ${
          isTrends ? "text-[#e21882]" : "text-[#555555]"
        }`}
      >
        <TrendsIcon active={isTrends} />
        <span className="mt-[3px] text-[11px] font-normal leading-none tracking-[-0.01em]">
          {t.trends}
        </span>
      </Link>

      <Link
        href="/cart"
        className={`flex flex-col items-center justify-center shein-tap ${
          isCart ? "text-[#e21882]" : "text-[#555555]"
        }`}
      >
        <span className="relative inline-flex items-center justify-center">
          <CartIcon active={isCart} />
          {displayCount > 0 && (
            <span
              key={displayCount}
              className="shein-badge-pop absolute -top-[4px] -right-[7px] min-w-[18px] h-[18px] px-1 rounded-full bg-[#e9431d] text-white text-[10.5px] font-bold flex items-center justify-center leading-none"
            >
              {displayCount > 99 ? "99+" : displayCount}
            </span>
          )}
        </span>
        <span className="mt-[3px] text-[11px] font-normal leading-none tracking-[-0.01em]">
          {t.cart}
        </span>
      </Link>

      <button
        type="button"
        onClick={onAccountClick}
        className={`flex flex-col items-center justify-center shein-tap cursor-pointer ${
          isMe ? "text-[#e21882]" : "text-[#555555]"
        }`}
      >
        <MeIcon active={isMe} />
        <span className="mt-[3px] text-[11px] font-normal leading-none tracking-[-0.01em]">
          {t.account}
        </span>
      </button>
    </nav>
  );
}
