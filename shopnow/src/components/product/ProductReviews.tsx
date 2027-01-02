"use client";

import { useState, useEffect } from "react";
import { ThumbsUp } from "lucide-react";
import type { Review } from "@/types";

interface ProductReviewsProps {
  productId: string;
  productName: string;
  onStatsLoaded?: (stats: { count: number; average: number }) => void;
}

export default function ProductReviews({
  productId,
  productName,
  onStatsLoaded,
}: ProductReviewsProps) {
  const [reviews, setReviews] = useState<Review[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [starFilter, setStarFilter] = useState<number | null>(null);
  const [helpfulClicked, setHelpfulClicked] = useState<Record<string, boolean>>({});

  // Form state
  const [rating, setRating] = useState(5);
  const [hoverRating, setHoverRating] = useState(0);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    void fetchReviews(false, controller.signal);
    return () => controller.abort();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [productId]);

  async function fetchReviews(bustCache = false, signal?: AbortSignal) {
    try {
      setLoading(true);
      const res = await fetch(
        `/api/reviews?product_id=${encodeURIComponent(productId)}`,
        {
          cache: bustCache ? "no-store" : "default",
          signal,
        }
      );
      if (res.ok) {
        const data: Review[] = await res.json();
        if (signal?.aborted) return;
        setReviews(data);
        const avg =
          data.length > 0
            ? data.reduce((sum, r) => sum + r.rating, 0) / data.length
            : 0;
        onStatsLoaded?.({ count: data.length, average: avg });
      }
    } catch (error) {
      if ((error as Error)?.name === "AbortError") return;
      console.error("Error fetching reviews:", error);
    } finally {
      if (!signal?.aborted) {
        setLoading(false);
      }
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);

    try {
      const res = await fetch("/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          product_id: productId,
          user_id: "demo-user-123",
          rating,
          title: title.trim() || null,
          comment: comment.trim() || null,
          verified_purchase: 0,
        }),
      });

      if (res.ok) {
        setRating(5);
        setTitle("");
        setComment("");
        setShowForm(false);
        void fetchReviews(true);
      }
    } catch (error) {
      console.error("Error submitting review:", error);
    } finally {
      setSubmitting(false);
    }
  }

  const averageRating =
    reviews.length > 0
      ? reviews.reduce((sum, r) => sum + r.rating, 0) / reviews.length
      : 0;

  const ratingCounts = [5, 4, 3, 2, 1].map(
    (star) => reviews.filter((r) => r.rating === star).length
  );

  const filteredReviews = starFilter
    ? reviews.filter((r) => r.rating === starFilter)
    : reviews;

  return (
    <section id="reviews" className="scroll-mt-24">
      {/* Header row (SHEIN style) */}
      <div className="flex items-center justify-between gap-4 mb-4">
        <h2 className="text-[18px] sm:text-[20px] font-bold text-[#222222]">
          Kundrecensioner ({reviews.length})
        </h2>
        <button
          type="button"
          onClick={() => setShowForm((v) => !v)}
          className="text-xs font-bold uppercase tracking-wider px-4 py-2 border border-[#222222] text-[#222222] hover:bg-[#222222] hover:text-white transition-colors cursor-pointer"
        >
          {showForm ? "Avbryt" : "Skriv recension"}
        </button>
      </div>

      {/* SHEIN #f7f7f7 Rating Summary Card */}
      {reviews.length > 0 && (
        <div className="bg-[#f7f7f7] p-4 sm:p-5 mb-5">
          <div className="grid grid-cols-1 sm:grid-cols-[auto_1fr] gap-5 sm:gap-10 items-center">
            {/* Average Rating */}
            <div className="flex flex-col items-start">
              <div className="flex items-center gap-2.5 mb-1">
                <span className="text-[36px] leading-none font-bold text-[#222222]">
                  {averageRating.toFixed(2)}
                </span>
                <div className="flex items-center gap-0.5">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <svg
                      key={star}
                      className="w-4 h-4"
                      fill={star <= Math.round(averageRating) ? "#f5a623" : "#dddddd"}
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
                    </svg>
                  ))}
                </div>
              </div>
              <p className="text-xs text-[#767676]">
                Baserat på {reviews.length}{" "}
                {reviews.length === 1 ? "recension" : "recensioner"}
              </p>
            </div>

            {/* Rating Distribution with SHEIN black bars */}
            <div className="space-y-1.5">
              {[5, 4, 3, 2, 1].map((star, idx) => {
                const pct =
                  reviews.length > 0
                    ? Math.round((ratingCounts[idx] / reviews.length) * 100)
                    : 0;
                return (
                  <button
                    key={star}
                    type="button"
                    onClick={() =>
                      setStarFilter(starFilter === star ? null : star)
                    }
                    className="w-full flex items-center gap-2.5 text-left group cursor-pointer"
                  >
                    <span className="text-xs text-[#666666] w-12 shrink-0 group-hover:text-[#222222]">
                      {star} stjärnor
                    </span>
                    <div className="flex-1 h-[4px] bg-[#e5e5e5] overflow-hidden">
                      <div
                        className="h-full bg-[#222222] transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="text-xs text-[#666666] w-9 text-right shrink-0">
                      {pct}%
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* SHEIN-style warm cream filter pills */}
      {reviews.length > 0 && (
        <div className="flex flex-wrap gap-2 mb-5">
          <button
            type="button"
            onClick={() => setStarFilter(null)}
            className={`px-3 py-1.5 text-xs rounded-[2px] transition-colors cursor-pointer ${
              starFilter === null
                ? "bg-[#faf6ef] border border-[#222222] text-[#222222] font-semibold"
                : "bg-[#faf6ef] border border-transparent text-[#555555] hover:border-[#cccccc]"
            }`}
          >
            Alla ({reviews.length})
          </button>
          {[5, 4, 3, 2, 1].map((star, idx) =>
            ratingCounts[idx] > 0 ? (
              <button
                key={star}
                type="button"
                onClick={() => setStarFilter(starFilter === star ? null : star)}
                className={`px-3 py-1.5 text-xs rounded-[2px] transition-colors cursor-pointer ${
                  starFilter === star
                    ? "bg-[#faf6ef] border border-[#222222] text-[#222222] font-semibold"
                    : "bg-[#faf6ef] border border-transparent text-[#555555] hover:border-[#cccccc]"
                }`}
              >
                {star} ★ ({ratingCounts[idx]})
              </button>
            ) : null
          )}
        </div>
      )}

      {/* Review Form */}
      {showForm && (
        <form
          onSubmit={handleSubmit}
          className="mb-6 p-4 sm:p-5 bg-[#fafafa] border border-[#ebebeb]"
        >
          <h3 className="text-sm font-bold text-[#222222] uppercase tracking-wide mb-4">
            Skriv din recension
          </h3>

          {/* Rating Input */}
          <div className="mb-4">
            <label className="block text-xs font-semibold text-[#222222] mb-1.5">
              Betyg *
            </label>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => setRating(star)}
                  onMouseEnter={() => setHoverRating(star)}
                  onMouseLeave={() => setHoverRating(0)}
                  className="transition-transform hover:scale-110 cursor-pointer"
                  aria-label={`${star} stjärnor`}
                >
                  <svg
                    className="w-7 h-7"
                    fill={star <= (hoverRating || rating) ? "#f5a623" : "#e5e5e5"}
                    viewBox="0 0 24 24"
                  >
                    <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
                  </svg>
                </button>
              ))}
              <span className="ml-2 text-xs text-[#767676]">
                {rating} av 5 stjärnor
              </span>
            </div>
          </div>

          {/* Title Input */}
          <div className="mb-3">
            <label
              htmlFor="review-title"
              className="block text-xs font-semibold text-[#222222] mb-1.5"
            >
              Rubrik (valfritt)
            </label>
            <input
              id="review-title"
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Sammanfatta din upplevelse"
              maxLength={100}
              className="w-full px-3 py-2 text-sm bg-white border border-[#dddddd] focus:outline-none focus:border-[#222222]"
            />
          </div>

          {/* Comment Input */}
          <div className="mb-4">
            <label
              htmlFor="review-comment"
              className="block text-xs font-semibold text-[#222222] mb-1.5"
            >
              Recension (valfritt)
            </label>
            <textarea
              id="review-comment"
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Berätta vad du tyckte om produkten, passform och kvalitet..."
              rows={4}
              maxLength={1000}
              className="w-full px-3 py-2 text-sm bg-white border border-[#dddddd] focus:outline-none focus:border-[#222222] resize-none"
            />
            <p className="text-[11px] text-[#999999] mt-1">
              {comment.length} / 1000 tecken
            </p>
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="w-full sm:w-auto px-8 py-2.5 bg-[#222222] text-white text-xs font-bold uppercase tracking-wider hover:bg-[#3a3a3a] transition-colors disabled:bg-[#cccccc] disabled:cursor-not-allowed cursor-pointer"
          >
            {submitting ? "Skickar..." : "Publicera recension"}
          </button>
        </form>
      )}

      {/* Reviews List */}
      <div className="divide-y divide-[#efefef]">
        {loading ? (
          <div className="text-center py-8">
            <div className="inline-block w-6 h-6 border-2 border-[#222222] border-t-transparent rounded-full animate-spin" />
          </div>
        ) : filteredReviews.length === 0 ? (
          <div className="text-center py-10 bg-[#fafafa] border border-[#f0f0f0]">
            <p className="text-sm font-medium text-[#222222] mb-1">
              {reviews.length === 0
                ? "Inga recensioner än"
                : "Inga recensioner matchar filtret"}
            </p>
            <p className="text-xs text-[#767676]">
              {reviews.length === 0
                ? `Bli den första att recensera ${productName}!`
                : "Prova att visa alla recensioner."}
            </p>
          </div>
        ) : (
          filteredReviews.map((review) => {
            const isHelpful = !!helpfulClicked[review.id];
            const helpfulTotal = (review.helpful_count || 0) + (isHelpful ? 1 : 0);

            return (
              <article key={review.id} className="py-5 first:pt-2">
                {/* Reviewer name + date */}
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-bold text-[#222222]">
                      {review.user?.name || "Anonym kund"}
                    </span>
                    <span className="text-[#999999]">
                      {new Date(review.created_at).toLocaleDateString("sv-SE", {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </span>
                  </div>
                  {review.verified_purchase === 1 && (
                    <span className="text-[11px] text-[#0d7a3e] font-medium">
                      ✓ Verifierat köp
                    </span>
                  )}
                </div>

                {/* Gold stars */}
                <div className="flex items-center gap-0.5 mb-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <svg
                      key={star}
                      className="w-3.5 h-3.5"
                      fill={star <= review.rating ? "#f5a623" : "#e5e5e5"}
                      viewBox="0 0 24 24"
                      aria-hidden="true"
                    >
                      <path d="M12 17.27L18.18 21l-1.64-7.03L22 9.24l-7.19-.61L12 2 9.19 8.63 2 9.24l5.46 4.73L5.82 21z" />
                    </svg>
                  ))}
                </div>

                {/* Review content */}
                {review.title && (
                  <h4 className="text-[13px] font-semibold text-[#222222] mb-1">
                    {review.title}
                  </h4>
                )}
                {review.comment && (
                  <p className="text-[13px] text-[#333333] leading-relaxed mb-3">
                    {review.comment}
                  </p>
                )}

                {/* Bottom SHEIN metadata row */}
                <div className="flex items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] text-[#999999] bg-[#f7f7f7] px-2 py-0.5">
                    Kundrecension
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      setHelpfulClicked((prev) => ({
                        ...prev,
                        [review.id]: !prev[review.id],
                      }))
                    }
                    className={`inline-flex items-center gap-1.5 text-xs transition-colors cursor-pointer ${
                      isHelpful
                        ? "text-[#222222] font-semibold"
                        : "text-[#767676] hover:text-[#222222]"
                    }`}
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    <span>Hjälpsam ({helpfulTotal})</span>
                  </button>
                </div>
              </article>
            );
          })
        )}
      </div>
    </section>
  );
}
