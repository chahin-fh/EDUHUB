"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { BookOpen, MessageSquare } from "lucide-react";
import { ActivityChart } from "@/components/dashboard/activity-chart";
import { ErrorState } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { api, errorMessage } from "@/lib/api";
import { timeAgo } from "@/lib/utils";

interface DashboardStats {
  enrolledCourses: number;
  completedLessons: number;
  tutors: number;
  progression: number;
  weeklyActivity: { name: string; lessons: number }[];
  recentActivities: {
    type: "course" | "message";
    title: string;
    description: string;
    date: string;
    courseId?: string;
  }[];
  courseProgress: {
    courseId: string;
    title: string;
    completionPercentage: number;
  }[];
}

export default function StudentOverview() {
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      const data = await api("/api/stats/dashboard");
      setStats(data.stats);
      setError("");
    } catch (err) {
      setError(errorMessage(err, "Impossible de charger vos statistiques."));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!stats) {
    return (
      <div className="space-y-6" role="status" aria-label="Chargement">
        <div className="shimmer-placeholder h-24 rounded-xl" />
        <div className="shimmer-placeholder h-72 rounded-xl" />
      </div>
    );
  }

  const figures = [
    ["Cours suivis", stats.enrolledCourses],
    ["Leçons terminées", stats.completedLessons],
    ["Progression moyenne", `${stats.progression} %`],
    ["Conversations", stats.tutors],
  ];

  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border lg:grid-cols-4">
        {figures.map(([label, value]) => (
          <div key={label} className="flex flex-col-reverse justify-end bg-card p-5">
            <dt className="text-sm text-muted-foreground">{label}</dt>
            <dd className="text-2xl font-bold">{value}</dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Mes cours</CardTitle>
            <CardDescription>Les derniers cours suivis</CardDescription>
          </CardHeader>
          <CardContent>
            {stats.courseProgress.length === 0 ? (
              <div className="flex flex-col items-start gap-4">
                <p className="text-sm text-muted-foreground">
                  Vous ne suivez pas encore de cours.
                </p>
                <Button asChild>
                  <Link href="/cours">Parcourir les cours</Link>
                </Button>
              </div>
            ) : (
              <ul className="space-y-5">
                {stats.courseProgress.map((course) => (
                  <li key={course.courseId}>
                    <div className="mb-2 flex items-baseline justify-between gap-3 text-sm">
                      <Link
                        href={`/cours/${course.courseId}`}
                        className="truncate font-medium hover:underline"
                      >
                        {course.title}
                      </Link>
                      <span className="text-muted-foreground">
                        {course.completionPercentage} %
                      </span>
                    </div>
                    <Progress
                      value={course.completionPercentage}
                      aria-label={`Progression de ${course.title}`}
                    />
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Leçons terminées</CardTitle>
            <CardDescription>7 derniers jours</CardDescription>
          </CardHeader>
          <CardContent>
            <ActivityChart data={stats.weeklyActivity} />
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Activité récente</CardTitle>
        </CardHeader>
        <CardContent>
          {stats.recentActivities.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Vos inscriptions et vos messages apparaîtront ici.
            </p>
          ) : (
            <ul className="-mx-2">
              {stats.recentActivities.map((activity, index) => {
                const Icon =
                  activity.type === "message" ? MessageSquare : BookOpen;
                return (
                  <li key={index}>
                    <Link
                      href={
                        activity.type === "message"
                          ? "/messages"
                          : `/cours/${activity.courseId}`
                      }
                      className="flex items-center gap-3 rounded-lg p-2 transition-colors hover:bg-muted"
                    >
                      <Icon className="h-5 w-5 shrink-0 text-muted-foreground" />
                      <span className="min-w-0 flex-1">
                        <span className="block text-sm font-medium">
                          {activity.title}
                        </span>
                        <span className="block truncate text-sm text-muted-foreground">
                          {activity.description}
                        </span>
                      </span>
                      <span className="shrink-0 text-xs text-muted-foreground">
                        {timeAgo(activity.date)}
                      </span>
                    </Link>
                  </li>
                );
              })}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
