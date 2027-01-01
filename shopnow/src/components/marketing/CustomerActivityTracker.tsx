"use client";

import { useEffect, useRef } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useCartStore } from "@/store/cartStore";

/**
 * Lättviktig, icke-påträngande aktivitetsspårare som registrerar besökta kategorier,
 * produktvisningar och varukorgsändringar via `/api/activity/track`.
 *
 * Servern ignorerar anonyma besökare utan inloggat konto (GDPR-dataminimering)
 * och alla nätverksfel fångas tyst så att butiksupplevelsen aldrig påverkas.
 */
export default function CustomerActivityTracker() {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const items = useCartStore((state) => state.items);
  const lastTrackedPathRef = useRef<string>("");
  const lastCartKeyRef = useRef<string>("");

  useEffect(() => {
    if (!pathname) return;
    const categoryQuery = searchParams.get("category")?.trim() || "";
    const trackKey = `${pathname}?cat=${categoryQuery}`;
    if (lastTrackedPathRef.current === trackKey) return;
    lastTrackedPathRef.current = trackKey;

    let payload: Record<string, unknown> | null = null;

    if (pathname.startsWith("/products/")) {
      const slug = decodeURIComponent(pathname.slice("/products/".length)).split("/")[0];
      if (slug) {
        payload = { action: "product_view", productSlug: slug };
      }
    } else if (pathname.startsWith("/category/")) {
      const slug = decodeURIComponent(pathname.slice("/category/".length)).split("/")[0];
      if (slug) {
        payload = { action: "category_view", categorySlug: slug };
      }
    } else if (categoryQuery) {
      payload = { action: "category_view", categorySlug: categoryQuery };
    }

    if (!payload) return;

    void fetch("/api/activity/track", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      keepalive: true,
    }).catch(() => {});
  }, [pathname, searchParams]);

  useEffect(() => {
    const cartKey = items
      .map((i) => `${i.product_id}:${i.quantity}:${i.price}`)
      .sort()
      .join("|");
    if (cartKey === lastCartKeyRef.current) return;
    lastCartKeyRef.current = cartKey;

    const timer = window.setTimeout(() => {
      const payload =
        items.length === 0
          ? { action: "cart_clear" }
          : {
              action: "cart_snapshot",
              items: items.slice(0, 12).map((item) => ({
                product_id: item.product_id,
                name: item.name,
                price: item.price,
                image: item.image,
                quantity: item.quantity,
              })),
            };

      void fetch("/api/activity/track", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        keepalive: true,
      }).catch(() => {});
    }, 1500);

    return () => window.clearTimeout(timer);
  }, [items]);

  return null;
}
