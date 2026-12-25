"use client";

import { useCallback, useEffect, useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import {
  Users,
  Banknote,
  BookOpen,
  Loader2,
  AlertCircle,
  Plus,
  GraduationCap,
  ShieldCheck,
  RefreshCw,
  ChevronRight,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { motion } from "framer-motion";
import { AnimatedSection } from "@/components/animated-section";
import { timeAgo } from "@/lib/utils";

import { API_BASE } from "@/lib/api-config";

interface MentorCourse {
  _id: string;
  title: string;
  category?: string;
  level?: string;
  status?: string;
  thumbnail?: string;
  price?: number;
  studentsEnrolled: number;
  revenue: number;
}

interface RecentEnrollment {
  _id: string;
  student?: { _id: string; name?: string; username?: string; email?: string; avatar?: string };
  course?: { _id: string; title?: string; courseName?: string };
  paymentStatus?: string;
  amountPaid?: number;
  completionPercentage?: number;
  status?: string;
  enrolledAt?: string;
}

interface MentorStats {
  coursesCount: number;
  studentsCount: number;
  revenue: number;
  avgCompletion: number;
  rating: number;
  ratingsCount: number;
  verified: boolean;
  courses: MentorCourse[];
  recentEnrollments: RecentEnrollment[];
}

function formatEUR(n: number) {
  return `${n.toLocaleString("fr-FR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })} €`;
}

function displayName(u?: { name?: string; username?: string; email?: string }) {
  return u?.name || u?.username || u?.email || "Étudiant";
}

export default function MentorOverview() {
  const router = useRouter();
  const [stats, setStats] = useState<MentorStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const fetchStats = useCallback(async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("authToken") || "";
      const res = await fetch(`${API_BASE}/api/monitor/stats`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (!res.ok) throw new Error(res.status === 429 ? "Trop de requêtes, patientez un instant" : `Erreur ${res.status}`);
      const data = await res.json();
      if (data.success) {
        setStats(data.stats);
        setError("");
      }
    } catch (err: any) {
      setError(err.message || "Erreur de chargement");
      console.error(err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchStats();
  }, [fetchStats]);

  if (loading) {
    return (
      <div className="flex justify-center py-16">
        <Loader2 className="h-10 w-10 animate-spin text-link" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex flex-col items-center gap-3 py-12 text-center">
        <AlertCircle className="h-10 w-10 text-red-500" />
        <p className="text-muted-foreground">{error}</p>
        <Button variant="outline" size="sm" onClick={fetchStats} className="gap-2 rounded-xl border-border">
          <RefreshCw className="h-4 w-4" /> Réessayer
        </Button>
      </div>
    );
  }

  if (!stats) return null;
  const s = stats;
  const figures = [
    ["Étudiants inscrits", s.studentsCount],
    ["Revenus", formatEUR(s.revenue), "paiements terminés"],
    ["Note moyenne", s.rating ? s.rating.toFixed(1) : "–", `${s.ratingsCount} avis`],
    ["Progression des étudiants", `${s.avgCompletion} %`],
  ];

  return (
    <div className="space-y-8">
      {/* Bandeau vérification */}
      <AnimatedSection>
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          className={`flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 rounded-2xl border p-5 ${
            s.verified
              ? "bg-green-500/10 border-green-500/25"
              : "bg-amber-500/10 border-amber-500/25"
          }`}
        >
          <div className="flex items-center gap-3">
            <div className={`p-2.5 rounded-xl ${s.verified ? "bg-green-500/15" : "bg-amber-500/15"}`}>
              {s.verified ? (
                <ShieldCheck className="h-6 w-6 text-green-700 dark:text-green-300" />
              ) : (
                <GraduationCap className="h-6 w-6 text-amber-700 dark:text-amber-300" />
              )}
            </div>
            <div>
              <p className={`font-semibold ${s.verified ? "text-green-700 dark:text-green-300" : "text-amber-700 dark:text-amber-300"}`}>
                {s.verified ? "Profil de moniteur vérifié" : "Profil en attente de vérification"}
              </p>
              <p className={`text-sm ${s.verified ? "text-green-700 dark:text-green-300" : "text-amber-700 dark:text-amber-300"}`}>
                {s.verified
                  ? "Votre badge de confiance est visible sur votre profil public."
                  : "L'équipe d'administration peut vérifier votre profil depuis l'espace admin."}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={() => router.push("/profile")} className="gap-2 rounded-xl border-border">
              Gérer mon profil <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </motion.div>
      </AnimatedSection>

      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border lg:grid-cols-4">
        {figures.map(([label, value, note]) => (
          <div key={label} className="flex flex-col-reverse justify-end bg-card p-5">
            <dt className="text-sm text-muted-foreground">
              {label}
              {note && <span className="block text-xs">{note}</span>}
            </dt>
            <dd className="text-2xl font-bold">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Mes cours */}
        <div className="lg:col-span-2 space-y-6">
          <Card className="border-border bg-card backdrop-blur-sm shadow-sm rounded-2xl overflow-hidden">
            <CardHeader className="border-b border-border">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="p-2 rounded-lg bg-primary/10">
                    <BookOpen className="h-5 w-5 text-link" />
                  </div>
                  <div>
                    <CardTitle>Mes cours</CardTitle>
                    <CardDescription>{s.coursesCount} cours créé{s.coursesCount > 1 ? "s" : ""}</CardDescription>
                  </div>
                </div>
                <Button variant="ghost" size="sm" onClick={() => router.push("/cours")} className="gap-1 text-link rounded-xl">
                  Voir tout <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </CardHeader>
            <CardContent className="p-4">
              {s.courses.length === 0 ? (
                <div className="py-10 text-center">
                  <BookOpen className="h-10 w-10 text-muted-foreground/60 mx-auto mb-3" />
                  <p className="text-muted-foreground">Vous n&apos;avez pas encore créé de cours</p>
                  <Button onClick={() => router.push("/cours/upload")} className="mt-4 gap-2 bg-primary rounded-xl">
                    <Plus className="h-4 w-4" /> Créer mon premier cours
                  </Button>
                </div>
              ) : (
                <div className="space-y-3">
                  {s.courses.map((c, idx) => (
                    <motion.div
                      key={c._id}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: idx * 0.05 }}
                      onClick={() => router.push(`/cours/${c._id}`)}
                      className="flex items-center gap-4 rounded-xl border border-border p-3 hover:bg-primary/5 hover:border-primary/20 transition-all cursor-pointer"
                    >
                      <div className="h-12 w-12 rounded-lg bg-primary flex items-center justify-center text-white font-bold flex-shrink-0 overflow-hidden">
                        {c.thumbnail ? (
                          // eslint-disable-next-line @next/next/no-img-element
                          <img src={c.thumbnail} alt={c.title} className="h-full w-full object-cover" />
                        ) : (
                          (c.title || "C").charAt(0).toUpperCase()
                        )}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span className="font-medium text-foreground truncate">{c.title}</span>
                          {c.status && (
                            <Badge variant="secondary" className={`text-xs ${c.status === "published" || c.status === "active" ? "bg-green-500/10 text-green-700 dark:text-green-300 border-green-500/25" : "bg-muted text-muted-foreground border-border"}`}>
                              {c.status === "published" || c.status === "active" ? "Publié" : "Brouillon"}
                            </Badge>
                          )}
                        </div>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5">
                          <span className="flex items-center gap-1"><Users className="h-3 w-3" /> {c.studentsEnrolled} étudiant{c.studentsEnrolled > 1 ? "s" : ""}</span>
                          {c.revenue > 0 && (
                            <span className="flex items-center gap-1 text-green-700 dark:text-green-300"><Banknote className="h-3 w-3" /> {formatEUR(c.revenue)}</span>
                          )}
                          {typeof c.price === "number" && c.price > 0 && <span>{formatEUR(c.price)}</span>}
                          {c.category && <span>{c.category}</span>}
                        </div>
                      </div>
                      <ChevronRight className="h-4 w-4 text-muted-foreground/60 flex-shrink-0" />
                    </motion.div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Inscriptions récentes */}
        <div className="space-y-6">
          <Card className="border-border bg-card backdrop-blur-sm shadow-sm rounded-2xl overflow-hidden">
            <CardHeader className="border-b border-border">
              <div className="flex items-center gap-3">
                <div className="p-2 rounded-lg bg-purple-500/15">
                  <Users className="h-5 w-5 text-purple-700 dark:text-purple-300" />
                </div>
                <div>
                  <CardTitle>Inscriptions récentes</CardTitle>
                  <CardDescription>Les derniers étudiants</CardDescription>
                </div>
              </div>
            </CardHeader>
            <CardContent className="p-4">
              {s.recentEnrollments.length === 0 ? (
                <p className="py-8 text-center text-sm text-muted-foreground">Aucune inscription pour le moment</p>
              ) : (
                <div className="space-y-3">
                  {s.recentEnrollments.map((e, idx) => (
                    <motion.div
                      key={e._id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: idx * 0.06 }}
                      className="flex items-start gap-3 rounded-xl border border-border p-3 hover:bg-purple-500/10 transition-colors"
                    >
                      <div className="h-9 w-9 rounded-lg bg-purple-600 flex items-center justify-center text-white text-sm font-bold flex-shrink-0">
                        {displayName(e.student).charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-medium text-foreground truncate text-sm">{displayName(e.student)}</span>
                          <span className="text-[11px] text-muted-foreground whitespace-nowrap">{timeAgo(e.enrolledAt)}</span>
                        </div>
                        <div className="text-xs text-muted-foreground truncate">
                          {e.course?.title || e.course?.courseName || "Cours"}
                        </div>
                        <div className="mt-2 flex items-center gap-2">
                          <Progress value={e.completionPercentage || 0} max={100} className="h-1.5 flex-1" />
                          <span className="text-[11px] text-muted-foreground">{e.completionPercentage || 0}%</span>
                        </div>
                        <div className="flex items-center gap-2 mt-1.5">
                          {e.paymentStatus === "completed" && (
                            <Badge className="text-[10px] bg-green-500/10 text-green-700 dark:text-green-300 border-green-500/25">{e.amountPaid ? `Payé · ${formatEUR(e.amountPaid)}` : "Gratuit"}</Badge>
                          )}
                          {e.status === "completed" && (
                            <Badge className="text-[10px] bg-primary/5 text-link border-primary/20">Terminé</Badge>
                          )}
                        </div>
                      </div>
                    </motion.div>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
