"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
// import { useSearchParams } from "next/navigation"; // ⚠️ Paiement commenté
import { ArrowLeft, Download, Link2, Loader2, Lock } from "lucide-react";
// import { CreditCard } from "lucide-react"; // ⚠️ Paiement commenté
import { toast } from "sonner";
import CourseContent from "@/components/courses/course-content";
import CourseReviews from "@/components/courses/course-reviews";
import {
  ErrorState,
  Page,
  PageHeader,
  PageLoader,
} from "@/components/layout/page";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
// ⚠️ Paiement commenté :
// import {
//   AlertDialog,
//   AlertDialogAction,
//   AlertDialogCancel,
//   AlertDialogContent,
//   AlertDialogDescription,
//   AlertDialogFooter,
//   AlertDialogHeader,
//   AlertDialogTitle,
//   AlertDialogTrigger,
// } from "@/components/ui/alert-dialog";
import { useAuth } from "@/contexts/AuthContext";
import { API_BASE } from "@/lib/api-config";
import { api, errorMessage } from "@/lib/api";
import {
  courseAuthor,
  courseFile,
  courseTitle,
  fileExtension,
  formatDate,
  formatFileSize,
  isPublished,
  languageLabel,
  priceLabel,
  statusLabel,
  type Course,
} from "@/lib/courses";
import { displayName, initials } from "@/lib/utils";

interface CourseResponse {
  course: Course;
  isEnrolled: boolean;
  canManage: boolean;
}

export default function CourseDetailPage() {
  const { id: courseId } = useParams<{ id: string }>();
  const router = useRouter();
  // const searchParams = useSearchParams(); // ⚠️ Paiement commenté
  const { user, isLoading, isAuthenticated } = useAuth();

  const [data, setData] = useState<CourseResponse | null>(null);
  const [error, setError] = useState("");
  const [completedLessons, setCompletedLessons] = useState<Set<string>>(
    new Set()
  );
  const [completionPercentage, setCompletionPercentage] = useState(0);
  const [updatingLesson, setUpdatingLesson] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [isEnrolling, setIsEnrolling] = useState(false);
  // const [showPaymentDialog, setShowPaymentDialog] = useState(false); // ⚠️ Paiement commenté

  const load = useCallback(async () => {
    try {
      const response = await api<CourseResponse>(`/api/courses/${courseId}`);
      setData(response);
      setError("");
      if (!response.isEnrolled) return;

      const { enrollments } = await api("/api/courses/my/enrolled");
      const enrollment = enrollments.find(
        (e: any) => e.course?._id === courseId
      );
      setCompletionPercentage(enrollment?.completionPercentage || 0);
      setCompletedLessons(
        new Set(
          (enrollment?.progress || [])
            .filter((p: any) => p.completed)
            .map((p: any) => `${p.moduleId}:${p.lessonId}`)
        )
      );
    } catch (err) {
      setError(errorMessage(err, "Impossible de charger ce cours."));
    }
  }, [courseId]);

  // Rechargé quand la session change : le contenu visible en dépend
  const userId = user?.id;
  useEffect(() => {
    if (!isLoading) load();
  }, [isLoading, userId, load]);

  // ⚠️ Gestion des query params de retour Stripe commentée (paiement désactivé) :
  // useEffect(() => {
  //   if (searchParams.get("success") === "true") {
  //     setIsEnrolled(true);
  //     toast.success("Paiement réussi ! Vous êtes maintenant inscrit au cours.", {
  //       duration: 5000,
  //     });
  //     // Nettoyer l'URL
  //     const url = new URL(window.location.href);
  //     url.searchParams.delete("success");
  //     window.history.replaceState({}, "", url.toString());
  //   }
  //   if (searchParams.get("cancelled") === "true") {
  //     toast.error("Paiement annulé. Vous n'avez pas été débité.", {
  //       duration: 5000,
  //     });
  //     const url = new URL(window.location.href);
  //     url.searchParams.delete("cancelled");
  //     window.history.replaceState({}, "", url.toString());
  //   }
  // }, [searchParams]);

  // ⚠️ Fonction de paiement (Stripe) commentée :
  // const handlePayment = async () => {
  //   if (!isAuthenticated) {
  //     router.push("/connexion");
  //     return;
  //   }
  //   try {
  //     setIsEnrolling(true);
  //     const token = localStorage.getItem("authToken");
  //     const res = await fetch(
  //       `${API_BASE}/api/payment/create-checkout-session`,
  //       {
  //         method: "POST",
  //         headers: {
  //           Authorization: `Bearer ${token}`,
  //           "Content-Type": "application/json",
  //         },
  //         body: JSON.stringify({ courseId }),
  //       }
  //     );
  //     const data = await res.json();
  //     if (!res.ok) {
  //       throw new Error(data.message || "Erreur de paiement");
  //     }
  //     if (data.url) {
  //       window.location.href = data.url;
  //     }
  //   } catch (err) {
  //     toast.error(
  //       err instanceof Error ? err.message : "Erreur lors du paiement"
  //     );
  //   } finally {
  //     setIsEnrolling(false);
  //     setShowPaymentDialog(false);
  //   }
  // };

  const handleEnrollFree = async () => {
    if (!isAuthenticated) {
      router.push("/connexion");
      return;
    }
    setIsEnrolling(true);
    try {
      await api(`/api/courses/${courseId}/enroll`, { method: "POST" });
      toast.success("Vous êtes inscrit à ce cours.");
      await load(); // débloque les leçons et le document
    } catch (err) {
      toast.error(errorMessage(err, "L'inscription a échoué."));
    } finally {
      setIsEnrolling(false);
    }
  };

  const toggleLesson = async (
    moduleId: string,
    lessonId: string,
    completed: boolean
  ) => {
    const key = `${moduleId}:${lessonId}`;
    setUpdatingLesson(key);
    try {
      const { enrollment } = await api(`/api/courses/${courseId}/progress`, {
        method: "PATCH",
        body: { moduleId, lessonId, completed },
      });
      setCompletionPercentage(enrollment?.completionPercentage || 0);
      setCompletedLessons((prev) => {
        const next = new Set(prev);
        if (completed) next.add(key);
        else next.delete(key);
        return next;
      });
    } catch (err) {
      toast.error(errorMessage(err, "La progression n'a pas été enregistrée."));
    } finally {
      setUpdatingLesson(null);
    }
  };

  const handleDownload = async (course: Course) => {
    setDownloading(true);
    try {
      const res = await fetch(`${API_BASE}/api/courses/${courseId}/download`, {
        headers: {
          Authorization: `Bearer ${localStorage.getItem("authToken")}`,
        },
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.message || "Le téléchargement a échoué.");
      }
      const url = URL.createObjectURL(await res.blob());
      const link = document.createElement("a");
      link.href = url;
      link.download = courseFile(course)?.originalName || courseTitle(course);
      link.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      toast.error(errorMessage(err, "Le téléchargement a échoué."));
    } finally {
      setDownloading(false);
    }
  };

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href);
      toast.success("Lien copié.");
    } catch {
      toast.error("Copie impossible : copiez l'adresse dans le navigateur.");
    }
  };

  const back = (
    <Button asChild variant="ghost" size="sm" className="-ml-2">
      <Link href="/cours">
        <ArrowLeft className="h-4 w-4" /> Tous les cours
      </Link>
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
  if (!data) return <PageLoader />;

  const { course, isEnrolled, canManage } = data;
  const author = courseAuthor(course);
  const authorName = displayName(author, "Auteur inconnu");
  const file = courseFile(course);
  const modules = (course.modules || []).filter((m) => m.lessons.length > 0);
  const canAccess = isEnrolled || canManage;
  const details = [
    ["Prix", priceLabel(course.price)],
    ["Niveau", course.level],
    ["Catégorie", course.category],
    ["Langue", languageLabel(course.language)],
    ["Inscrits", course.studentsEnrolled || 0],
    ["Publié le", formatDate(course.createdAt)],
  ].filter(([, value]) => value !== undefined && value !== "");

  return (
    <Page>
      <div className="space-y-4">
        {back}
        <PageHeader title={courseTitle(course)}>
          {!isPublished(course) && (
            <span className="rounded-md bg-amber-500/15 px-2 py-1 text-xs font-medium text-amber-700 dark:text-amber-300">
              {statusLabel(course.status)}
            </span>
          )}
          <Button variant="outline" onClick={copyLink}>
            <Link2 className="h-4 w-4" /> Copier le lien
          </Button>
        </PageHeader>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <aside className="space-y-6 lg:sticky lg:top-6 lg:order-2">
          <Card>
            <CardContent className="space-y-5">
              {isEnrolled ? (
                <div className="space-y-2">
                  <p className="font-semibold">Vous suivez ce cours</p>
                  {modules.length > 0 && (
                    <>
                      <Progress
                        value={completionPercentage}
                        aria-label="Progression"
                      />
                      <p className="text-sm text-muted-foreground">
                        {completionPercentage} % terminé
                      </p>
                    </>
                  )}
                </div>
              ) : canManage ? (
                <p className="text-sm text-muted-foreground">
                  Vous gérez ce cours : tout son contenu vous est accessible.
                </p>
              ) : (
                <div className="space-y-3">
                  {/* ⚠️ Paiement commenté : inscription directe (gratuite) */}
                  <Button
                    size="lg"
                    className="w-full"
                    disabled={isEnrolling}
                    onClick={handleEnrollFree}
                  >
                    {isEnrolling && <Loader2 className="h-4 w-4 animate-spin" />}
                    S&apos;inscrire gratuitement
                  </Button>
                  {!!course.price && (
                    <p className="text-xs text-muted-foreground">
                      Le paiement en ligne n&apos;est pas actif : ce cours est
                      accessible sans frais pour le moment.
                    </p>
                  )}
                    {/* Ancien dialogue d'inscription / paiement (Stripe) commenté :
                    <AlertDialog
                      open={showPaymentDialog}
                      onOpenChange={setShowPaymentDialog}
                    >
                      <AlertDialogTrigger asChild>
                        <Button
                          size="lg"
                          disabled={isEnrolling}
                          className={`w-full rounded-xl font-semibold py-6 transition-all transform hover:scale-105 text-lg shadow-xl ${
                            course.price && course.price > 0
                              ? "bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700"
                              : "bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                          }`}
                        >
                          {isEnrolling ? (
                            <>
                              <Loader2 className="h-5 w-5 animate-spin mr-2" />
                              {course.price && course.price > 0
                                ? "Redirection vers le paiement..."
                                : "Inscription en cours..."}
                            </>
                          ) : (
                            <>
                              {course.price && course.price > 0 ? (
                                <>
                                  <CreditCard className="h-5 w-5 mr-2" />
                                  S&apos;inscrire –{" "}
                                  {course.discountPrice || course.price} €
                                </>
                              ) : (
                                <>
                                  <Lock className="h-5 w-5 mr-2" />
                                  S&apos;inscrire gratuitement
                                </>
                              )}
                            </>
                          )}
                        </Button>
                      </AlertDialogTrigger>
                      <AlertDialogContent>
                        <AlertDialogHeader>
                          <AlertDialogTitle>
                            Confirmer votre inscription
                          </AlertDialogTitle>
                          <AlertDialogDescription>
                            {course.price && course.price > 0
                              ? `Vous allez être redirigé vers Stripe pour payer ${
                                  course.discountPrice || course.price
                                } €.`
                              : "Ce cours est gratuit. Confirmez pour vous inscrire immédiatement."}
                          </AlertDialogDescription>
                        </AlertDialogHeader>
                        <div className="bg-gray-50 rounded-lg p-4 my-4">
                          <div className="flex justify-between items-center">
                            <span className="font-medium text-gray-900">
                              {course.title || course.courseName}
                            </span>
                            <span className="font-bold text-lg">
                              {course.price && course.price > 0
                                ? `${course.discountPrice || course.price} €`
                                : "Gratuit"}
                            </span>
                          </div>
                        </div>
                        <AlertDialogFooter>
                          <AlertDialogCancel>Annuler</AlertDialogCancel>
                          <AlertDialogAction
                            onClick={
                              course.price && course.price > 0
                                ? handlePayment
                                : handleEnrollFree
                            }
                            disabled={isEnrolling}
                            className={
                              course.price && course.price > 0
                                ? "bg-gradient-to-r from-amber-500 to-orange-600 hover:from-amber-600 hover:to-orange-700"
                                : "bg-gradient-to-r from-blue-600 to-purple-600 hover:from-blue-700 hover:to-purple-700"
                            }
                          >
                            {isEnrolling ? (
                              <>
                                <Loader2 className="h-4 w-4 animate-spin mr-2" />
                                {course.price && course.price > 0
                                  ? "Paiement..."
                                  : "Inscription..."}
                              </>
                            ) : course.price && course.price > 0 ? (
                              "Payer avec Stripe"
                            ) : (
                              "Confirmer l'inscription"
                            )}
                          </AlertDialogAction>
                        </AlertDialogFooter>
                      </AlertDialogContent>
                    </AlertDialog>

                    [// Liens rapides après inscription]
                    <div className="mt-3 text-center">
                      <p className="text-xs text-gray-400">
                        {course.price && course.price > 0
                          ? "Paiement sécurisé par Stripe"
                          : "Aucun paiement nécessaire"}
                      </p>
                    </div>
                    */}
                </div>
              )}

              {file && (
                <div className="space-y-3 border-t pt-5">
                  <div className="min-w-0 text-sm">
                    <p className="truncate font-medium">
                      {file.originalName || "Document du cours"}
                    </p>
                    <p className="text-muted-foreground">
                      {[fileExtension(file), formatFileSize(file.size)]
                        .filter(Boolean)
                        .join(" · ")}
                    </p>
                  </div>
                  {canAccess ? (
                    <Button
                      variant="outline"
                      className="w-full"
                      disabled={downloading}
                      onClick={() => handleDownload(course)}
                    >
                      {downloading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Download className="h-4 w-4" />
                      )}
                      Télécharger
                    </Button>
                  ) : (
                    <p className="flex items-center gap-2 text-sm text-muted-foreground">
                      <Lock className="h-4 w-4" /> Réservé aux inscrits
                    </p>
                  )}
                </div>
              )}

              <dl className="space-y-2.5 border-t pt-5 text-sm">
                {details.map(([label, value]) => (
                  <div key={label} className="flex justify-between gap-4">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="text-right font-medium">{value}</dd>
                  </div>
                ))}
              </dl>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="flex items-center gap-3">
              <Avatar className="h-11 w-11">
                <AvatarImage src={author?.avatar} />
                <AvatarFallback className="bg-primary/15 text-sm font-semibold text-link">
                  {initials(authorName)}
                </AvatarFallback>
              </Avatar>
              <div className="min-w-0">
                <p className="text-xs text-muted-foreground">Proposé par</p>
                {author?._id ? (
                  <Link
                    href={`/users/${author._id}`}
                    className="block truncate font-semibold hover:underline"
                  >
                    {authorName}
                  </Link>
                ) : (
                  <p className="truncate font-semibold">{authorName}</p>
                )}
              </div>
            </CardContent>
          </Card>
        </aside>

        <div className="min-w-0 space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>À propos de ce cours</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="whitespace-pre-wrap text-sm leading-relaxed text-muted-foreground [overflow-wrap:anywhere]">
                {course.description || "L'auteur n'a pas ajouté de description."}
              </p>
            </CardContent>
          </Card>

          {modules.length > 0 && (
            <Card>
              <CardHeader>
                <CardTitle>Leçons</CardTitle>
              </CardHeader>
              <CardContent>
                <CourseContent
                  modules={modules}
                  completed={completedLessons}
                  updating={updatingLesson}
                  onToggle={isEnrolled ? toggleLesson : undefined}
                />
              </CardContent>
            </Card>
          )}

          <CourseReviews courseId={courseId} isEnrolled={isEnrolled} />
        </div>
      </div>
    </Page>
  );
}
