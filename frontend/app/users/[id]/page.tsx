"use client";

// ⚠️ Paiement commenté : la restriction « payer pour contacter les moniteurs »
// (useCanContactMonitors + PaymentDialog) est désactivée.

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  BadgeCheck,
  Loader2,
  MessageSquare,
  Pencil,
  Star,
} from "lucide-react";
import { toast } from "sonner";
import { ErrorState, Page, PageLoader } from "@/components/layout/page";
import { RatingStars, ReviewForm } from "@/components/rating-stars";
import SocialLinks from "@/components/social-links";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { NativeSelect } from "@/components/ui/native-select";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { api, errorMessage } from "@/lib/api";
import type { ChatUser } from "@/lib/chat";
import type { MatchRequest } from "@/lib/matching";
import { displayName, initials } from "@/lib/utils";

interface SubjectLevel {
  subject: { _id: string; name: string } | null;
  level: string;
  verified?: boolean;
}

interface UserData extends ChatUser {
  role: "admin" | "user";
  isMonitor: boolean;
  isActive: boolean;
  bio?: string;
  city?: string;
  country?: string;
  github?: string;
  linkedin?: string;
  createdAt: string;
  learningGoals?: SubjectLevel[];
  monitorProfile?: {
    expertise?: SubjectLevel[];
    verified?: boolean;
    rating?: number;
    ratingsCount?: number;
  };
}

interface Review {
  _id: string;
  from: ChatUser | null;
  subject: { _id: string; name: string } | null;
  rating: number;
  comment?: string;
  createdAt: string;
}

interface CourseSummary {
  _id: string;
  courseName?: string;
  description?: string;
  category?: string;
  level?: string;
}

// Une matière supprimée peut laisser une référence vide
const known = (items?: SubjectLevel[]) =>
  (items || []).filter(
    (item): item is SubjectLevel & { subject: { _id: string; name: string } } =>
      !!item.subject?._id
  );

const formatDate = (value: string) =>
  new Date(value).toLocaleDateString("fr-FR", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });

export default function UserDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const currentUser = useRequireAuth();
  const currentUserId = currentUser?.id;

  const [profile, setProfile] = useState<UserData | null>(null);
  const [courses, setCourses] = useState<CourseSummary[]>([]);
  const [reviews, setReviews] = useState<Review[]>([]);
  const [requests, setRequests] = useState<MatchRequest[]>([]);
  const [error, setError] = useState("");
  const [sendingSubject, setSendingSubject] = useState<string | null>(null);
  const [reviewSubject, setReviewSubject] = useState("");
  const [sendingReview, setSendingReview] = useState(false);

  const load = useCallback(async () => {
    try {
      const [details, reviewData, requestData] = await Promise.all([
        api<{ user: UserData; courses: CourseSummary[] }>(
          `/api/usersList/${id}`
        ),
        api<{ reviews: Review[] }>(`/api/reviews/user/${id}`),
        api<{ requests: MatchRequest[] }>("/api/matching/requests"),
      ]);
      setProfile(details.user);
      setCourses(details.courses || []);
      setReviews(reviewData.reviews || []);
      setRequests(requestData.requests || []);
      setError("");
    } catch (err) {
      setError(errorMessage(err, "Impossible de charger ce profil."));
    }
  }, [id]);

  useEffect(() => {
    if (currentUserId) load();
  }, [currentUserId, load]);

  const back = (
    <Button
      variant="ghost"
      size="sm"
      className="-ml-2 self-start"
      onClick={() =>
        window.history.length > 1 ? router.back() : router.push("/mentors")
      }
    >
      <ArrowLeft className="h-4 w-4" /> Retour
    </Button>
  );

  if (error) {
    return (
      <Page>
        {back}
        <ErrorState message={error} onRetry={load} />
      </Page>
    );
  }
  if (!currentUser || !profile) return <PageLoader />;

  const name = displayName(profile);
  const isOwn = currentUser.id === profile._id;
  const expertise = profile.isMonitor
    ? known(profile.monitorProfile?.expertise)
    : [];
  const goals = known(profile.learningGoals);
  const location = [profile.city, profile.country].filter(Boolean).join(", ");
  const withThisUser = requests.filter(
    (r) => r.mentor._id === profile._id || r.requester._id === profile._id
  );
  const isPending = (subjectId: string) =>
    withThisUser.some(
      (r) =>
        r.status === "pending" &&
        r.mentor._id === profile._id &&
        r.subject._id === subjectId
    );
  // On ne note qu'une matière travaillée ensemble, et une seule fois
  const reviewable = Array.from(
    new Map(
      withThisUser
        .filter(
          (r) =>
            r.status === "accepted" &&
            !reviews.some(
              (review) =>
                review.from?._id === currentUser.id &&
                review.subject?._id === r.subject._id
            )
        )
        .map((r) => [r.subject._id, r.subject.name])
    )
  );
  const activeReviewSubject =
    reviewable.find(([subjectId]) => subjectId === reviewSubject)?.[0] ||
    reviewable[0]?.[0];

  const requestSession = async (subject: { _id: string; name: string }) => {
    setSendingSubject(subject._id);
    try {
      const { request } = await api<{ request: MatchRequest }>(
        "/api/matching/request",
        {
          method: "POST",
          body: {
            mentorId: profile._id,
            subjectId: subject._id,
            message: `Bonjour, j'aimerais apprendre ${subject.name} avec vous !`,
          },
        }
      );
      setRequests((prev) => [request, ...prev]);
      toast.success("Demande envoyée. Vous serez prévenu de la réponse.");
    } catch (err) {
      toast.error(errorMessage(err, "La demande n'a pas été envoyée."));
    } finally {
      setSendingSubject(null);
    }
  };

  const submitReview = async (data: { rating: number; comment: string }) => {
    setSendingReview(true);
    try {
      await api("/api/reviews", {
        method: "POST",
        body: {
          toUserId: profile._id,
          subjectId: activeReviewSubject,
          ...data,
        },
      });
      toast.success("Merci, votre avis est publié.");
      await load();
    } catch (err) {
      toast.error(errorMessage(err, "L'avis n'a pas été envoyé."));
    } finally {
      setSendingReview(false);
    }
  };

  return (
    <Page>
      {back}
      <header className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <Avatar className="h-20 w-20">
          <AvatarImage src={profile.avatar} />
          <AvatarFallback className="bg-primary text-xl font-semibold text-primary-foreground">
            {initials(name)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1 space-y-1">
          <h1 className="flex items-center gap-2 text-2xl font-bold tracking-tight sm:text-3xl">
            <span className="truncate">{name}</span>
            {profile.monitorProfile?.verified && (
              <BadgeCheck
                className="h-6 w-6 shrink-0 text-link"
                aria-label="Mentor vérifié"
              />
            )}
          </h1>
          <p className="text-sm text-muted-foreground">
            {[
              profile.role === "admin"
                ? "Administration"
                : profile.isMonitor
                ? "Mentor"
                : "Étudiant",
              location,
              `Membre depuis ${new Date(profile.createdAt).getFullYear()}`,
              !profile.isActive && "Compte suspendu",
            ]
              .filter(Boolean)
              .join(" · ")}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            {profile.isMonitor && (
              <RatingStars
                initialRating={profile.monitorProfile?.rating || 0}
                count={reviews.length}
                readonly
                showValue
                size="sm"
              />
            )}
            <SocialLinks github={profile.github} linkedin={profile.linkedin} />
          </div>
        </div>
        {isOwn ? (
          <Button asChild variant="outline">
            <Link href="/profile">
              <Pencil className="h-4 w-4" /> Modifier mon profil
            </Link>
          </Button>
        ) : (
          profile.isActive && (
            <Button asChild>
              <Link href={`/messages?user=${profile._id}`}>
                <MessageSquare className="h-4 w-4" /> Envoyer un message
              </Link>
            </Button>
          )
        )}
      </header>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Présentation</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-line text-sm leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">
                {profile.bio || `${name} n'a pas encore écrit sa présentation.`}
              </p>
            </CardContent>
          </Card>

          {profile.isMonitor && (
            <Card>
              <CardHeader>
                <CardTitle>Matières enseignées</CardTitle>
              </CardHeader>
              <CardContent>
                {expertise.length === 0 ? (
                  <p className="text-sm text-muted-foreground">
                    Aucune matière renseignée.
                  </p>
                ) : (
                  <ul className="divide-y">
                    {expertise.map(({ subject, level, verified }) => (
                      <li
                        key={subject._id}
                        className="flex flex-wrap items-center gap-3 py-3 first:pt-0 last:pb-0"
                      >
                        <div className="min-w-0 flex-1">
                          <p className="font-medium">{subject.name}</p>
                          <p className="text-sm text-muted-foreground">
                            {level}
                            {verified && " · Vérifié"}
                          </p>
                        </div>
                        {!isOwn && profile.isActive && (
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={
                              isPending(subject._id) || sendingSubject !== null
                            }
                            onClick={() => requestSession(subject)}
                          >
                            {sendingSubject === subject._id && (
                              <Loader2 className="h-4 w-4 animate-spin" />
                            )}
                            {isPending(subject._id)
                              ? "Demande en attente"
                              : "Demander une session"}
                          </Button>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          )}

          {courses.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Cours publiés</CardTitle>
              </CardHeader>
              <CardContent>
                <ul className="divide-y">
                  {courses.map((course) => (
                    <li key={course._id} className="py-3 first:pt-0 last:pb-0">
                      <Link
                        href={`/cours/${course._id}`}
                        className="font-medium hover:underline"
                      >
                        {course.courseName || "Cours sans titre"}
                      </Link>
                      <p className="text-sm text-muted-foreground">
                        {[course.category, course.level]
                          .filter(Boolean)
                          .join(" · ")}
                      </p>
                    </li>
                  ))}
                </ul>
              </CardContent>
            </Card>
          )}

          {(profile.isMonitor || reviews.length > 0) && (
            <Card>
              <CardHeader>
                <CardTitle>Avis</CardTitle>
                {!isOwn && reviewable.length === 0 && (
                  <CardDescription>
                    Vous pourrez donner votre avis après une demande de session
                    acceptée.
                  </CardDescription>
                )}
              </CardHeader>
              <CardContent className="space-y-6">
                {!isOwn && reviewable.length > 0 && (
                  <div className="space-y-4 rounded-lg bg-muted p-4">
                    {reviewable.length > 1 && (
                      <label className="block space-y-2 text-sm font-medium">
                        <span>Matière</span>
                        <NativeSelect
                          value={activeReviewSubject}
                          onChange={(event) =>
                            setReviewSubject(event.target.value)
                          }
                        >
                          {reviewable.map(([subjectId, label]) => (
                            <option key={subjectId} value={subjectId}>
                              {label}
                            </option>
                          ))}
                        </NativeSelect>
                      </label>
                    )}
                    <ReviewForm
                      key={activeReviewSubject}
                      onSubmit={submitReview}
                      loading={sendingReview}
                    />
                  </div>
                )}
                {reviews.length === 0 ? (
                  <p className="flex items-center gap-2 text-sm text-muted-foreground">
                    <Star className="h-4 w-4" /> Pas encore d&apos;avis.
                  </p>
                ) : (
                  <ul className="divide-y">
                    {reviews.map((review) => (
                      <li key={review._id} className="py-4 first:pt-0 last:pb-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <p className="text-sm font-medium">
                            {displayName(review.from, "Compte supprimé")}
                          </p>
                          <RatingStars
                            initialRating={review.rating}
                            readonly
                            size="sm"
                          />
                        </div>
                        <p className="text-xs text-muted-foreground">
                          {[review.subject?.name, formatDate(review.createdAt)]
                            .filter(Boolean)
                            .join(" · ")}
                        </p>
                        {review.comment && (
                          <p className="mt-2 text-sm [overflow-wrap:anywhere]">
                            {review.comment}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        <Card>
          <CardHeader>
            <CardTitle>Souhaite apprendre</CardTitle>
          </CardHeader>
          <CardContent>
            {goals.length === 0 ? (
              <p className="text-sm text-muted-foreground">
                Aucun objectif renseigné.
              </p>
            ) : (
              <ul className="space-y-3">
                {goals.map(({ subject, level }) => (
                  <li
                    key={subject._id}
                    className="flex justify-between gap-3 text-sm"
                  >
                    <span className="font-medium">{subject.name}</span>
                    <span className="text-muted-foreground">{level}</span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </Page>
  );
}
