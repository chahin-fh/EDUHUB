"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Search, Users } from "lucide-react";
import {
  EmptyState,
  ErrorState,
  Page,
  PageHeader,
} from "@/components/layout/page";
import Pager from "@/components/layout/pager";
import MentorTile, {
  type MentorSummary,
} from "@/components/mentors/mentor-tile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";
import { useDebouncedValue } from "@/hooks/use-debounced-value";
import { api, errorMessage } from "@/lib/api";
import { cn } from "@/lib/utils";

const NO_FILTERS = { subject: "", rating: "", experience: "" };

export default function MentorsPage() {
  const [query, setQuery] = useState("");
  const [filters, setFilters] = useState(NO_FILTERS);
  const [page, setPage] = useState(1);
  const [mentors, setMentors] = useState<MentorSummary[]>([]);
  const [subjects, setSubjects] = useState<string[]>([]);
  const [pagination, setPagination] = useState({ pages: 1, total: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const search = useDebouncedValue(query.trim());

  useEffect(() => {
    const controller = new AbortController();
    const params = new URLSearchParams({ page: String(page), limit: "12" });
    Object.entries({ search, ...filters }).forEach(([key, value]) => {
      if (value) params.set(key, value);
    });
    setLoading(true);
    api(`/api/usersList/public?${params}`, { signal: controller.signal })
      .then((data) => {
        setMentors(data.users);
        setSubjects(data.subjects || []);
        setPagination(data.pagination);
        setError("");
        setLoading(false);
      })
      .catch((err) => {
        if (controller.signal.aborted) return;
        setError(errorMessage(err, "Impossible de charger les mentors."));
        setLoading(false);
      });
    return () => controller.abort();
  }, [search, filters, page, attempt]);

  // Recherche transmise par l'accueil : /mentors?q=… ou ?subject=…
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setQuery(params.get("q") || "");
    const subject = params.get("subject");
    if (subject) setFilters((prev) => ({ ...prev, subject }));
  }, []);

  const setFilter = (key: keyof typeof NO_FILTERS, value: string) => {
    setFilters((prev) => ({ ...prev, [key]: value }));
    setPage(1);
  };
  const hasFilters = !!query || Object.values(filters).some(Boolean);
  const reset = () => {
    setQuery("");
    setFilters(NO_FILTERS);
    setPage(1);
  };

  return (
    <Page>
      <PageHeader
        title="Trouver un mentor"
        description="Des étudiants qui maîtrisent une matière et prennent le temps de l'expliquer."
      />

      <div className="grid gap-3 sm:grid-cols-3 lg:grid-cols-[1fr_auto_auto_auto]">
        <div className="relative sm:col-span-3 lg:col-span-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder="Nom, matière ou mot de la présentation"
            aria-label="Rechercher un mentor"
            className="h-10 bg-card pl-9"
          />
        </div>
        <NativeSelect
          aria-label="Matière"
          value={filters.subject}
          onChange={(event) => setFilter("subject", event.target.value)}
        >
          <option value="">Toutes les matières</option>
          {subjects.map((subject) => (
            <option key={subject}>{subject}</option>
          ))}
        </NativeSelect>
        <NativeSelect
          aria-label="Note minimale"
          value={filters.rating}
          onChange={(event) => setFilter("rating", event.target.value)}
        >
          <option value="">Toutes les notes</option>
          <option value="4">4 étoiles et plus</option>
          <option value="3">3 étoiles et plus</option>
        </NativeSelect>
        <NativeSelect
          aria-label="Ancienneté sur EduHub"
          value={filters.experience}
          onChange={(event) => setFilter("experience", event.target.value)}
        >
          <option value="">Toute ancienneté</option>
          <option value="beginner">Moins de 1 an</option>
          <option value="intermediate">1 à 3 ans</option>
          <option value="senior">Plus de 3 ans</option>
        </NativeSelect>
      </div>

      {error ? (
        <ErrorState message={error} onRetry={() => setAttempt((n) => n + 1)} />
      ) : loading && mentors.length === 0 ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="shimmer-placeholder h-56 rounded-xl" />
          ))}
        </div>
      ) : mentors.length === 0 ? (
        <EmptyState
          icon={Users}
          title="Aucun mentor trouvé"
          description={
            hasFilters
              ? "Essayez une autre recherche ou retirez des filtres."
              : "Aucun mentor n'est encore inscrit."
          }
        >
          {hasFilters && (
            <Button variant="outline" onClick={reset}>
              Effacer les filtres
            </Button>
          )}
        </EmptyState>
      ) : (
        <section
          aria-busy={loading}
          className={cn("space-y-6 transition-opacity", loading && "opacity-60")}
        >
          <div className="flex h-8 items-center justify-between text-sm text-muted-foreground">
            <p>
              {pagination.total} mentor{pagination.total > 1 ? "s" : ""}
            </p>
            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={reset}>
                Effacer les filtres
              </Button>
            )}
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {mentors.map((mentor) => (
              <MentorTile key={mentor._id} mentor={mentor}>
                <Button asChild variant="outline" className="w-full">
                  <Link href={`/users/${mentor._id}`}>Voir le profil</Link>
                </Button>
              </MentorTile>
            ))}
          </div>
          <Pager page={page} pages={pagination.pages} onChange={setPage} />
        </section>
      )}
    </Page>
  );
}
