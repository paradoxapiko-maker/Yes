"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useState, useRef, useEffect } from "react";
import { Check, ChevronLeft, ChevronRight, Share2, X, ZoomIn } from "lucide-react";
import type { ProductImage } from "@/types";

interface ProductImageGalleryProps {
  images: ProductImage[];
  productName: string;
  productSlug: string;
  onShare?: () => void;
  linkCopied?: boolean;
}

export default function ProductImageGallery({
  images,
  productName,
  productSlug,
  onShare,
  linkCopied = false,
}: ProductImageGalleryProps) {
  const router = useRouter();
  const [selectedIndex, setSelectedIndex] = useState(0);
  const [lightboxOpen, setLightboxOpen] = useState(false);
  const mobileTrackRef = useRef<HTMLDivElement>(null);

  const imageArray: ProductImage[] =
    images.length > 0
      ? images
      : [
          {
            id: "fallback-1",
            product_id: "",
            url: `https://picsum.photos/seed/${productSlug}/600/800`,
            alt: productName,
            sort_order: 0,
          },
        ];

  // Reset selected image when images array changes (e.g. switching color variant)
  const firstImageUrl = imageArray[0]?.url ?? "";
  const resetKey = `${productSlug}|${firstImageUrl}`;
  const [prevResetKey, setPrevResetKey] = useState(resetKey);
  if (resetKey !== prevResetKey) {
    setPrevResetKey(resetKey);
    setSelectedIndex(0);
  }

  useEffect(() => {
    if (mobileTrackRef.current) {
      mobileTrackRef.current.scrollTo({ left: 0, behavior: "instant" as ScrollBehavior });
    }
  }, [resetKey]);

  const safeIndex = Math.min(selectedIndex, imageArray.length - 1);
  const currentImage = imageArray[safeIndex];

  function handleMobileScroll() {
    const el = mobileTrackRef.current;
    if (!el || el.clientWidth === 0) return;
    const idx = Math.round(el.scrollLeft / el.clientWidth);
    if (idx !== selectedIndex && idx >= 0 && idx < imageArray.length) {
      setSelectedIndex(idx);
    }
  }

  function goToIndex(idx: number) {
    const clamped = Math.max(0, Math.min(imageArray.length - 1, idx));
    setSelectedIndex(clamped);
    if (mobileTrackRef.current) {
      mobileTrackRef.current.scrollTo({
        left: clamped * mobileTrackRef.current.clientWidth,
        behavior: "smooth",
      });
    }
  }

  return (
    <div className="w-full">
      {/* ── MOBILE: Full-bleed swipeable carousel (SHEIN m-site style) ── */}
      <div className="md:hidden relative -mx-3 sm:-mx-5 bg-[#f6f6f6]">
        {/* Floating translucent Back & Share buttons (SHEIN mobile PDP overlay) */}
        <div className="absolute top-3 inset-x-3 z-10 flex items-center justify-between pointer-events-none">
          <button
            type="button"
            onClick={() => router.back()}
            aria-label="Tillbaka"
            className="pointer-events-auto w-8 h-8 rounded-full bg-black/40 backdrop-blur-[2px] text-white flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
          >
            <ChevronLeft className="w-5 h-5" strokeWidth={2} />
          </button>
          {onShare && (
            <button
              type="button"
              onClick={onShare}
              aria-label="Dela produkt"
              className="pointer-events-auto w-8 h-8 rounded-full bg-black/40 backdrop-blur-[2px] text-white flex items-center justify-center active:scale-95 transition-transform cursor-pointer"
            >
              {linkCopied ? (
                <Check className="w-4 h-4 text-[#4ade80]" strokeWidth={2.5} />
              ) : (
                <Share2 className="w-4 h-4" strokeWidth={2} />
              )}
            </button>
          )}
        </div>

        <div
          ref={mobileTrackRef}
          onScroll={handleMobileScroll}
          className="flex overflow-x-auto snap-x snap-mandatory scrollbar-none"
        >
          {imageArray.map((img, index) => (
            <div
              key={`${img.id}-${index}`}
              className="relative w-full shrink-0 snap-center aspect-[3/4] bg-[#f6f6f6]"
              onClick={() => setLightboxOpen(true)}
            >
              <Image
                src={img.url}
                alt={img.alt || `${productName} - bild ${index + 1}`}
                fill
                className="object-cover"
                loading={index === 0 ? "eager" : "lazy"}
                fetchPriority={index === 0 ? "high" : "auto"}
                decoding="async"
                sizes="100vw"
              />
            </div>
          ))}
        </div>

        {/* Image counter pill (bottom-right, SHEIN signature) */}
        {imageArray.length > 1 && (
          <div className="absolute bottom-3 right-3 bg-black/50 text-white text-[11px] font-medium px-2.5 py-0.5 rounded-full tracking-wide pointer-events-none">
            {safeIndex + 1}/{imageArray.length}
          </div>
        )}

        {/* Subtle progress dots */}
        {imageArray.length > 1 && (
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-1.5 pointer-events-none">
            {imageArray.map((img, idx) => (
              <span
                key={`dot-${img.id}-${idx}`}
                className={`block rounded-full transition-all ${
                  idx === safeIndex
                    ? "w-4 h-1.5 bg-[#222222]"
                    : "w-1.5 h-1.5 bg-white/75"
                }`}
              />
            ))}
          </div>
        )}
      </div>

      {/* ── DESKTOP: Left vertical 56×74 thumbnail strip + 3:4 portrait main image (SHEIN desktop style) ── */}
      <div className="hidden md:flex flex-row gap-[8px] items-start">
        {/* Vertical thumbnail strip */}
        {imageArray.length > 1 && (
          <div className="flex flex-col gap-[6px] w-[58px] shrink-0 max-h-[760px] overflow-y-auto scrollbar-none">
            {imageArray.map((img, index) => {
              const isActive = safeIndex === index;
              return (
                <button
                  key={`${img.id}-${index}`}
                  type="button"
                  onClick={() => setSelectedIndex(index)}
                  onMouseEnter={() => setSelectedIndex(index)}
                  aria-label={`Visa bild ${index + 1}`}
                  className={`relative w-[58px] h-[76px] shrink-0 bg-[#f6f6f6] transition-all ${
                    isActive
                      ? "border border-[#222222] p-[2px]"
                      : "border border-transparent opacity-80 hover:opacity-100 hover:border-[#cccccc]"
                  }`}
                >
                  <div className="relative w-full h-full overflow-hidden bg-[#f6f6f6]">
                    <Image
                      src={img.url}
                      alt={img.alt || `${productName} - miniatyr ${index + 1}`}
                      fill
                      loading="lazy"
                      decoding="async"
                      className="object-cover"
                      sizes="58px"
                    />
                  </div>
                </button>
              );
            })}
          </div>
        )}

        {/* Main portrait image */}
        <div
          className="relative flex-1 aspect-[3/4] max-h-[820px] bg-[#f6f6f6] overflow-hidden group cursor-zoom-in"
          onClick={() => setLightboxOpen(true)}
        >
          <Image
            src={currentImage.url}
            alt={currentImage.alt || productName}
            fill
            className="object-cover transition-transform duration-300 group-hover:scale-[1.02]"
            loading="eager"
            fetchPriority="high"
            decoding="async"
            sizes="(max-width: 1024px) 60vw, 670px"
          />

          {/* Subtle zoom badge on hover */}
          <div className="absolute bottom-3 right-3 bg-white/90 text-[#222222] p-2 rounded-full shadow-sm opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
            <ZoomIn className="w-4 h-4" />
          </div>

          {/* Left / Right navigation arrows on hover */}
          {imageArray.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goToIndex(safeIndex === 0 ? imageArray.length - 1 : safeIndex - 1);
                }}
                aria-label="Föregående bild"
                className="absolute left-3 top-1/2 -translate-y-1/2 w-9 h-9 bg-transparent text-[#222222] hover:opacity-70 drop-shadow-[0_1px_3px_rgba(255,255,255,0.95)] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10 cursor-pointer"
              >
                <ChevronLeft className="w-6 h-6" strokeWidth={1.75} />
              </button>

              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goToIndex(safeIndex === imageArray.length - 1 ? 0 : safeIndex + 1);
                }}
                aria-label="Nästa bild"
                className="absolute right-3 top-1/2 -translate-y-1/2 w-9 h-9 bg-transparent text-[#222222] hover:opacity-70 drop-shadow-[0_1px_3px_rgba(255,255,255,0.95)] flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity z-10 cursor-pointer"
              >
                <ChevronRight className="w-6 h-6" strokeWidth={1.75} />
              </button>
            </>
          )}
        </div>
      </div>

      {/* ── LIGHTBOX MODAL (click-to-zoom) ── */}
      {lightboxOpen && (
        <div
          className="fixed inset-0 z-50 bg-black/85 flex items-center justify-center p-4"
          onClick={() => setLightboxOpen(false)}
        >
          <button
            type="button"
            onClick={() => setLightboxOpen(false)}
            aria-label="Stäng förhandsvisning"
            className="absolute top-4 right-4 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>

          {imageArray.length > 1 && (
            <>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goToIndex(safeIndex === 0 ? imageArray.length - 1 : safeIndex - 1);
                }}
                aria-label="Föregående bild"
                className="absolute left-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronLeft className="w-6 h-6" />
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  goToIndex(safeIndex === imageArray.length - 1 ? 0 : safeIndex + 1);
                }}
                aria-label="Nästa bild"
                className="absolute right-4 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <ChevronRight className="w-6 h-6" />
              </button>
            </>
          )}

          <div
            className="relative w-full max-w-[700px] aspect-[3/4] max-h-[85vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <Image
              src={currentImage.url}
              alt={currentImage.alt || productName}
              fill
              decoding="async"
              className="object-contain"
              sizes="90vw"
            />
          </div>

          {imageArray.length > 1 && (
            <div className="absolute bottom-5 left-1/2 -translate-x-1/2 text-white/80 text-xs font-medium bg-black/50 px-3 py-1 rounded-full">
              {safeIndex + 1} / {imageArray.length}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
