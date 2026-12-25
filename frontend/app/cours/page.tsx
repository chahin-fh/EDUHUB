"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { BookOpen, Plus, Search } from "lucide-react";
import CourseCard from "@/components/courses/course-card";
import {
  EmptyState,
  ErrorState,
  Page,
  PageHeader,
} from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { api, errorMessage } from "@/lib/api";
import type { Course } from "@/lib/courses";
import { cn } from "@/lib/utils";

export default function CoursesPage() {
  const { user, isLoading } = useAuth();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("");
  const [attempt, setAttempt] = useState(0);

  const userId = user?.id;
  useEffect(() => {
    // La liste dépend de la session : un auteur voit aussi ses brouillons
    if (isLoading) return;
    let active = true;
    setLoading(true);
    api<{ courses: Course[] }>("/api/courses")
      .then((data) => {
        if (!active) return;
        setCourses(data.courses);
        setError("");
      })
      .catch((err) => {
        if (active) {
          setError(errorMessage(err, "Impossible de charger les cours."));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [isLoading, userId, attempt]);

  const categories = useMemo(
    () =>
      Array.from(
        new Set(courses.flatMap((c) => (c.category ? [c.category] : [])))
      ).sort(),
    [courses]
  );
  const search = query.trim().toLowerCase();
  const visible = courses.filter(
    (course) =>
      (!category || course.category === category) &&
      [course.title, course.courseName, course.description]
        .join(" ")
        .toLowerCase()
        .includes(search)
  );
  const canPublish = user?.role === "admin" || user?.isMonitor;

  return (
    <Page>
      <PageHeader
        title="Cours"
        description="Des supports et des leçons préparés par les mentors d'EduHub."
      >
        {canPublish && (
          <Button asChild>
            <Link href="/cours/upload">
              <Plus className="h-4 w-4" /> Ajouter un cours
            </Link>
          </Button>
        )}
      </PageHeader>

      <div className="space-y-4">
        <div className="relative max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Rechercher un cours"
            aria-label="Rechercher un cours"
            className="h-10 bg-card pl-9"
          />
        </div>
        {categories.length > 1 && (
          <div
            role="group"
            aria-label="Filtrer par catégorie"
            className="flex flex-wrap gap-2"
          >
            {["", ...categories].map((item) => (
              <button
                key={item || "all"}
                type="button"
                aria-pressed={category === item}
                onClick={() => setCategory(item)}
                className={cn(
                  "rounded-md border px-3 py-1.5 text-sm font-medium transition-colors",
                  category === item
                    ? "border-primary bg-primary text-primary-foreground"
                    : "bg-card text-muted-foreground hover:text-foreground"
                )}
              >
                {item || "Toutes"}
              </button>
            ))}
          </div>
        )}
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => setAttempt((n) => n + 1)} />
      ) : loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="shimmer-placeholder h-60 rounded-xl" />
          ))}
        </div>
      ) : visible.length === 0 ? (
        <EmptyState
          icon={BookOpen}
          title={
            courses.length === 0
              ? "Aucun cours publié pour l'instant"
              : "Aucun cours ne correspond"
          }
          description={
            courses.length === 0
              ? "Les cours des mentors apparaîtront ici."
              : "Essayez un autre mot ou une autre catégorie."
          }
        >
          {courses.length > 0 && (
            <Button
              variant="outline"
              onClick={() => {
                setQuery("");
                setCategory("");
              }}
            >
              Effacer la recherche
            </Button>
          )}
        </EmptyState>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {visible.map((course) => (
            <CourseCard key={course._id} course={course} />
          ))}
        </div>
      )}
    </Page>
  );
}
