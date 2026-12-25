"use client";

import { useState } from "react";
import { Star } from "lucide-react";
import { cn } from "@/lib/utils";

interface RatingStarsProps {
  initialRating?: number;
  readonly?: boolean;
  size?: "sm" | "md" | "lg";
  onChange?: (rating: number) => void;
  showValue?: boolean;
  count?: number;
}

export function RatingStars({
  initialRating = 0,
  readonly = false,
  size = "md",
  onChange,
  showValue = false,
  count,
}: RatingStarsProps) {
  const [hoveredRating, setHoveredRating] = useState(0);
  const [currentRating, setCurrentRating] = useState(initialRating);

  const sizeMap = {
    sm: "h-3.5 w-3.5",
    md: "h-5 w-5",
    lg: "h-7 w-7",
  };

  const handleClick = (rating: number) => {
    if (readonly) return;
    setCurrentRating(rating);
    onChange?.(rating);
  };

  const displayRating = readonly ? initialRating : currentRating;

  if (readonly) {
    return (
      <span className="inline-flex items-center gap-0.5">
        <span
          className="inline-flex"
          role="img"
          aria-label={
            initialRating > 0
              ? `Note : ${initialRating.toFixed(1)} sur 5`
              : "Pas encore noté"
          }
        >
          {[1, 2, 3, 4, 5].map((star) => (
            <Star
              key={star}
              className={cn(
                sizeMap[size],
                star <= Math.round(initialRating)
                  ? "fill-amber-500 text-amber-500"
                  : "text-muted-foreground/40"
              )}
            />
          ))}
        </span>
        {showValue && initialRating > 0 && (
          <span className="ml-1.5 text-sm font-medium">
            {initialRating.toFixed(1)}
          </span>
        )}
        {count !== undefined && (
          <span className="ml-1 text-xs text-muted-foreground">({count})</span>
        )}
      </span>
    );
  }

  return (
    <div className="flex items-center gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          aria-label={`${star} étoile${star > 1 ? "s" : ""}`}
          aria-pressed={star === currentRating}
          onClick={() => handleClick(star)}
          onMouseEnter={() => !readonly && setHoveredRating(star)}
          onMouseLeave={() => !readonly && setHoveredRating(0)}
          className={cn(
            "transition-all duration-150",
            !readonly && "cursor-pointer hover:scale-110",
            readonly && "cursor-default"
          )}
        >
          <Star
            className={cn(
              sizeMap[size],
              "transition-colors",
              star <= (hoveredRating || Math.round(displayRating))
                ? "text-amber-500 fill-amber-500"
                : "text-muted-foreground/40 fill-transparent",
              hoveredRating >= star && !readonly && "drop-shadow-md"
            )}
          />
        </button>
      ))}
      {showValue && (
        <span className="ml-2 text-sm text-muted-foreground font-medium">
          {displayRating > 0 ? displayRating.toFixed(1) : "—"}
        </span>
      )}
      {count !== undefined && (
        <span className="ml-1 text-xs text-muted-foreground">({count})</span>
      )}
    </div>
  );
}

export function ReviewForm({
  onSubmit,
  loading = false,
  initialRating = 0,
  initialComment = "",
}: {
  onSubmit: (data: { rating: number; comment: string }) => void;
  loading?: boolean;
  initialRating?: number;
  initialComment?: string;
}) {
  const [rating, setRating] = useState(initialRating);
  const [comment, setComment] = useState(initialComment);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) return;
    onSubmit({ rating, comment });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <p className="text-sm font-medium mb-2">Votre note</p>
        <RatingStars
          initialRating={rating}
          onChange={setRating}
          size="lg"
          showValue
        />
      </div>
      <div>
        <label htmlFor="review-comment" className="block text-sm font-medium mb-2">
          Commentaire (facultatif)
        </label>
        <textarea
          id="review-comment"
          value={comment}
          onChange={(e) => setComment(e.target.value)}
          placeholder="Partagez votre expérience..."
          rows={3}
          maxLength={1000}
          className="w-full rounded-lg border border-border px-3 py-2 text-sm bg-background resize-none"
        />
      </div>
      <button
        type="submit"
        disabled={rating === 0 || loading}
        className="inline-flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg font-medium hover:bg-primary/90 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
      >
        {loading ? "Envoi..." : "Envoyer l'avis"}
      </button>
    </form>
  );
}
