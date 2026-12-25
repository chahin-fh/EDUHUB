"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ErrorState } from "@/components/layout/page";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { api, errorMessage } from "@/lib/api";
import type { ChatUser } from "@/lib/chat";
import { displayName, initials, timeAgo } from "@/lib/utils";

interface CourseRef {
  _id: string;
  title?: string;
  courseName?: string;
}

interface AdminStats {
  users: { total: number; monitors: number };
  courses: { total: number; published: number };
  enrollments: number;
  messages: number;
  reviews: number;
  recentUsers: (ChatUser & { createdAt: string })[];
  recentCourses: (CourseRef & {
    createdAt: string;
    instructor?: ChatUser | null;
    uploadedBy?: ChatUser | null;
  })[];
  recentEnrollments: {
    _id: string;
    createdAt: string;
    student?: ChatUser | null;
    course?: CourseRef | null;
  }[];
  recentMessages: {
    _id: string;
    text?: string;
    createdAt: string;
    sender?: ChatUser | null;
  }[];
}

interface Activity {
  id: string;
  date: string;
  person?: ChatUser | null;
  action: string;
  course?: CourseRef | null;
}

export default function AdminOverview() {
  const [stats, setStats] = useState<AdminStats | null>(null);
  const [error, setError] = useState("");

  const load = useCallback(async () => {
    try {
      setStats((await api("/api/stats/admin")).stats);
      setError("");
    } catch (err) {
      setError(errorMessage(err, "Impossible de charger les statistiques."));
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (error) return <ErrorState message={error} onRetry={load} />;
  if (!stats) {
    return (
      <div className="space-y-6" role="status" aria-label="Chargement">
        <div className="shimmer-placeholder h-28 rounded-xl" />
        <div className="shimmer-placeholder h-80 rounded-xl" />
      </div>
    );
  }

  const figures = [
    ["Utilisateurs", stats.users.total, `${stats.users.monitors} mentors`],
    ["Cours", stats.courses.total, `${stats.courses.published} publiés`],
    ["Inscriptions aux cours", stats.enrollments, ""],
    ["Messages échangés", stats.messages, `${stats.reviews} avis sur mentors`],
  ];

  const activities: Activity[] = [
    ...stats.recentUsers.map((user) => ({
      id: `u-${user._id}`,
      date: user.createdAt,
      person: user,
      action: "a créé un compte",
    })),
    ...stats.recentCourses.map((course) => ({
      id: `c-${course._id}`,
      date: course.createdAt,
      person: course.instructor || course.uploadedBy,
      action: "a créé le cours",
      course,
    })),
    ...stats.recentEnrollments.map((enrollment) => ({
      id: `e-${enrollment._id}`,
      date: enrollment.createdAt,
      person: enrollment.student,
      action: "s'est inscrit à",
      course: enrollment.course,
    })),
  ]
    .sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime())
    .slice(0, 10);

  return (
    <div className="space-y-6">
      <dl className="grid grid-cols-2 gap-px overflow-hidden rounded-xl border bg-border lg:grid-cols-4">
        {figures.map(([label, value, note]) => (
          <div
            key={label}
            className="flex flex-col-reverse justify-end bg-card p-5"
          >
            <dt className="text-sm text-muted-foreground">
              {label}
              {note && <span className="block text-xs">{note}</span>}
            </dt>
            <dd className="text-2xl font-bold">
              {value.toLocaleString("fr-FR")}
            </dd>
          </div>
        ))}
      </dl>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
        <Card>
          <CardHeader>
            <CardTitle>Activité récente</CardTitle>
          </CardHeader>
          <CardContent>
            {activities.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucune activité.</p>
            ) : (
              <ul className="divide-y">
                {activities.map((activity) => (
                  <li
                    key={activity.id}
                    className="flex items-baseline justify-between gap-4 py-3 text-sm first:pt-0 last:pb-0"
                  >
                    <p className="min-w-0">
                      <span className="font-medium">
                        {displayName(activity.person, "Compte supprimé")}
                      </span>{" "}
                      <span className="text-muted-foreground">
                        {activity.action}
                      </span>{" "}
                      {activity.action !== "a créé un compte" &&
                        (activity.course ? (
                          <Link
                            href={`/cours/${activity.course._id}`}
                            className="text-link hover:underline"
                          >
                            {activity.course.title ||
                              activity.course.courseName}
                          </Link>
                        ) : (
                          "un cours supprimé"
                        ))}
                    </p>
                    <span className="shrink-0 text-xs text-muted-foreground">
                      {timeAgo(activity.date)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Derniers messages</CardTitle>
          </CardHeader>
          <CardContent>
            {stats.recentMessages.length === 0 ? (
              <p className="text-sm text-muted-foreground">Aucun message.</p>
            ) : (
              <ul className="space-y-4">
                {stats.recentMessages.map((message) => {
                  const name = displayName(message.sender, "Compte supprimé");
                  return (
                    <li key={message._id} className="flex items-start gap-3">
                      <Avatar className="h-8 w-8">
                        <AvatarImage src={message.sender?.avatar} />
                        <AvatarFallback className="bg-primary/15 text-xs font-semibold text-link">
                          {initials(name)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1 text-sm">
                        <p className="flex justify-between gap-2">
                          <span className="truncate font-medium">{name}</span>
                          <span className="shrink-0 text-xs text-muted-foreground">
                            {timeAgo(message.createdAt)}
                          </span>
                        </p>
                        <p className="truncate text-muted-foreground">
                          {message.text || "Pièce jointe"}
                        </p>
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
