"use client";

import Image from "next/image";
import { useState, type ReactNode } from "react";
import {
  getCategoryCircleObjectClass,
  type CategoryThumbnailsPayload,
} from "@/lib/mobileCategoryTree";

const CLIENT_CACHE_TTL_MS = 5 * 60 * 1000;
let cachedClientThumbnails: {
  data: CategoryThumbnailsPayload;
  expiresAt: number;
} | null = null;
let thumbnailsPromise: Promise<CategoryThumbnailsPayload | null> | null = null;

export function getCachedCategoryThumbnails(): CategoryThumbnailsPayload | null {
  if (cachedClientThumbnails && cachedClientThumbnails.expiresAt > Date.now()) {
    return cachedClientThumbnails.data;
  }
  return null;
}

export function loadCategoryThumbnails(): Promise<CategoryThumbnailsPayload | null> {
  const cached = getCachedCategoryThumbnails();
  if (cached) return Promise.resolve(cached);

  if (!thumbnailsPromise) {
    thumbnailsPromise = fetch("/api/categories/thumbnails")
      .then((res) =>
        res.ok ? (res.json() as Promise<CategoryThumbnailsPayload>) : null
      )
      .then((data) => {
        if (data && data.main && data.sub) {
          cachedClientThumbnails = {
            data,
            expiresAt: Date.now() + CLIENT_CACHE_TTL_MS,
          };
          thumbnailsPromise = null;
          return data;
        }
        thumbnailsPromise = null;
        return null;
      })
      .catch(() => {
        thumbnailsPromise = null;
        return null;
      });
  }

  return thumbnailsPromise;
}

interface CategoryCircleImageProps {
  /** Ordered list of candidate product image URLs for this category/subcategory */
  urls: string[];
  alt: string;
  slug: string;
  sizes?: string;
  className?: string;
  fallback: ReactNode;
}

/**
 * Renders a SHEIN-framed circular category product photo with automatic
 * candidate fallback if any supplier CDN image fails to load.
 */
export default function CategoryCircleImage({
  urls,
  alt,
  slug,
  sizes = "82px",
  className = "",
  fallback,
}: CategoryCircleImageProps) {
  const urlsKey = urls.join("|");
  const [state, setState] = useState<{ key: string; idx: number }>({
    key: urlsKey,
    idx: 0,
  });

  const activeIdx = state.key === urlsKey ? state.idx : 0;
  const currentUrl = urls[activeIdx] ?? null;

  if (!currentUrl) {
    return <>{fallback}</>;
  }

  return (
    <Image
      src={currentUrl}
      alt={alt}
      fill
      loading="lazy"
      decoding="async"
      sizes={sizes}
      className={`${getCategoryCircleObjectClass(slug)} ${className}`.trim()}
      onError={() => {
        setState({ key: urlsKey, idx: activeIdx + 1 });
      }}
    />
  );
}
