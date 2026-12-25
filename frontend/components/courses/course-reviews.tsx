"use client";

import { useCallback, useEffect, useState } from "react";
import { Star } from "lucide-react";
import { toast } from "sonner";
import { RatingStars, ReviewForm } from "@/components/rating-stars";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { api, errorMessage } from "@/lib/api";
import type { ChatUser } from "@/lib/chat";
import { formatDate } from "@/lib/courses";
import { displayName } from "@/lib/utils";

interface CourseReview {
  _id: string;
  rating: number;
  comment?: string;
  createdAt?: string;
  user?: ChatUser | null;
}

interface ReviewStats {
  total: number;
  average: number;
  distribution: number[];
}

export default function CourseReviews({
  courseId,
  isEnrolled,
}: {
  courseId: string;
  isEnrolled: boolean;
}) {
  const [reviews, setReviews] = useState<CourseReview[]>([]);
  const [stats, setStats] = useState<ReviewStats | null>(null);
  const [mine, setMine] = useState<CourseReview | null>(null);
  const [editing, setEditing] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const [all, own] = await Promise.all([
        api<{ reviews: CourseReview[]; stats: ReviewStats }>(
          `/api/course-reviews/${courseId}`
        ),
        isEnrolled
          ? api<{ review: CourseReview | null }>(
              `/api/course-reviews/mine/${courseId}`
            )
          : { review: null },
      ]);
      setReviews(all.reviews);
      setStats(all.stats);
      setMine(own.review);
      setError("");
    } catch (err) {
      setError(errorMessage(err, "Impossible de charger les avis."));
    }
  }, [courseId, isEnrolled]);

  useEffect(() => {
    load();
  }, [load]);

  const run = async (action: () => Promise<unknown>, success: string) => {
    setSaving(true);
    try {
      await action();
      toast.success(success);
      setEditing(false);
      setConfirming(false);
      await load();
    } catch (err) {
      toast.error(errorMessage(err, "L'avis n'a pas été enregistré."));
    } finally {
      setSaving(false);
    }
  };

  const submit = (data: { rating: number; comment: string }) =>
    run(
      () =>
        mine
          ? api(`/api/course-reviews/${mine._id}`, {
              method: "PATCH",
              body: data,
            })
          : api("/api/course-reviews", {
              method: "POST",
              body: { courseId, ...data },
            }),
      mine ? "Avis modifié." : "Merci, votre avis est publié."
    );

  return (
    <Card>
      <CardHeader>
        <CardTitle>Avis des étudiants</CardTitle>
        {stats && stats.total > 0 ? (
          <div className="flex items-center gap-2 text-sm text-muted-foreground">
            <RatingStars initialRating={stats.average} readonly showValue />
            {stats.total} avis
          </div>
        ) : (
          !isEnrolled && (
            <CardDescription>
              Les étudiants inscrits peuvent donner leur avis.
            </CardDescription>
          )
        )}
      </CardHeader>
      <CardContent className="space-y-6">
        {error && <p className="text-sm text-destructive">{error}</p>}
        {isEnrolled && (!mine || editing) && !error && (
          <div className="space-y-3 rounded-lg bg-muted p-4">
            <ReviewForm
              key={mine?._id || "new"}
              initialRating={mine?.rating}
              initialComment={mine?.comment}
              onSubmit={submit}
              loading={saving}
            />
            {editing && (
              <Button variant="ghost" size="sm" onClick={() => setEditing(false)}>
                Annuler
              </Button>
            )}
          </div>
        )}
        {stats && reviews.length === 0 ? (
          <p className="flex items-center gap-2 text-sm text-muted-foreground">
            <Star className="h-4 w-4" /> Pas encore d&apos;avis.
          </p>
        ) : (
          <ul className="divide-y">
            {reviews.map((review) => (
              <li key={review._id} className="py-4 first:pt-0 last:pb-0">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p className="text-sm font-medium">
                    {displayName(review.user, "Compte supprimé")}
                  </p>
                  <RatingStars
                    initialRating={review.rating}
                    readonly
                    size="sm"
                  />
                </div>
                <p className="text-xs text-muted-foreground">
                  {formatDate(review.createdAt)}
                </p>
                {review.comment && (
                  <p className="mt-2 whitespace-pre-wrap text-sm [overflow-wrap:anywhere]">
                    {review.comment}
                  </p>
                )}
                {mine?._id === review._id && !editing && (
                  <div className="mt-3 flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => setEditing(true)}
                    >
                      Modifier
                    </Button>
                    <Button
                      size="sm"
                      variant={confirming ? "destructive" : "ghost"}
                      disabled={saving}
                      onBlur={() => setConfirming(false)}
                      onClick={() =>
                        confirming
                          ? run(
                              () =>
                                api(`/api/course-reviews/${review._id}`, {
                                  method: "DELETE",
                                }),
                              "Avis supprimé."
                            )
                          : setConfirming(true)
                      }
                    >
                      {confirming ? "Confirmer la suppression" : "Supprimer"}
                    </Button>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </CardContent>
    </Card>
  );
}
