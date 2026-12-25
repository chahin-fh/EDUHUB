"use client";

// ⚠️ Paiement commenté : la restriction « payer pour contacter les moniteurs »
// (useCanContactMonitors + PaymentDialog) est désactivée ; tout utilisateur
// connecté peut demander une session.

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, GraduationCap, Loader2, Search, Users } from "lucide-react";
import { toast } from "sonner";
import {
  EmptyState,
  ErrorState,
  Page,
  PageHeader,
} from "@/components/layout/page";
import MentorTile, {
  type MentorSummary,
} from "@/components/mentors/mentor-tile";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { api, errorMessage } from "@/lib/api";
import type { MatchRequest } from "@/lib/matching";

interface Subject {
  _id: string;
  name: string;
  category?: string;
  mentorCount: number;
}

export default function ApprendrePage() {
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState<Subject | null>(null);
  const [mentors, setMentors] = useState<MentorSummary[]>([]);
  // Demandes en attente, sous la forme « mentor:matière »
  const [pending, setPending] = useState<Set<string>>(new Set());
  const [sendingTo, setSendingTo] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const request = selected
      ? Promise.all([
          api(`/api/matching/find?subject=${selected._id}`),
          api<{ sent: MatchRequest[] }>("/api/matching/requests?type=sent"),
        ]).then(([found, requests]) => {
          if (!active) return;
          setMentors(found.mentors);
          setPending(
            new Set(
              requests.sent
                .filter((r) => r.status === "pending")
                .map((r) => `${r.mentor._id}:${r.subject._id}`)
            )
          );
        })
      : api<{ subjects: Subject[] }>("/api/matching/subjects").then((data) => {
          if (active) setSubjects(data.subjects);
        });
    request
      .catch((err) => {
        if (active) setError(errorMessage(err, "Le chargement a échoué."));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selected, attempt]);

  const choose = (subject: Subject) => {
    if (!isAuthenticated) {
      toast.info("Connectez-vous pour voir les étudiants disponibles.");
      router.push("/connexion");
      return;
    }
    setMentors([]);
    setSelected(subject);
  };

  const requestSession = async (mentor: MentorSummary) => {
    if (!selected) return;
    setSendingTo(mentor._id);
    try {
      await api("/api/matching/request", {
        method: "POST",
        body: {
          mentorId: mentor._id,
          subjectId: selected._id,
          message: `Bonjour, j'aimerais apprendre ${selected.name} avec vous !`,
        },
      });
      setPending((prev) => new Set(prev).add(`${mentor._id}:${selected._id}`));
      toast.success("Demande envoyée. Vous serez prévenu de la réponse.");
    } catch (err) {
      toast.error(errorMessage(err, "La demande n'a pas été envoyée."));
    } finally {
      setSendingTo(null);
    }
  };

  const search = query.trim().toLowerCase();
  const visible = subjects.filter((s) => s.name.toLowerCase().includes(search));

  return (
    <Page>
      {selected ? (
        <div className="space-y-4">
          <Button
            variant="ghost"
            size="sm"
            className="-ml-2"
            onClick={() => setSelected(null)}
          >
            <ArrowLeft className="h-4 w-4" /> Toutes les matières
          </Button>
          <PageHeader
            title={`Apprendre ${selected.name}`}
            description="Demandez une session : dès qu'elle est acceptée, une conversation s'ouvre."
          />
        </div>
      ) : (
        <PageHeader
          title="Que voulez-vous apprendre ?"
          description="Choisissez une matière pour voir les étudiants qui l'enseignent."
        />
      )}

      {error ? (
        <ErrorState message={error} onRetry={() => setAttempt((n) => n + 1)} />
      ) : loading ? (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <div key={i} className="shimmer-placeholder h-24 rounded-xl" />
          ))}
        </div>
      ) : selected ? (
        mentors.length === 0 ? (
          <EmptyState
            icon={Users}
            title={`Personne d'autre n'enseigne ${selected.name}`}
            description="Revenez plus tard ou choisissez une matière proche."
          />
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {mentors.map((mentor) => {
              const isPending = pending.has(`${mentor._id}:${selected._id}`);
              return (
                <MentorTile key={mentor._id} mentor={mentor}>
                  <Button
                    className="w-full"
                    variant={isPending ? "secondary" : "default"}
                    disabled={isPending || sendingTo !== null}
                    onClick={() => requestSession(mentor)}
                  >
                    {sendingTo === mentor._id && (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    )}
                    {isPending ? "Demande en attente" : "Demander une session"}
                  </Button>
                </MentorTile>
              );
            })}
          </div>
        )
      ) : subjects.length === 0 ? (
        <EmptyState
          icon={GraduationCap}
          title="Aucune matière n'a encore de mentor"
          description="Vous maîtrisez une matière ? Ajoutez-la à votre profil pour être le premier."
        >
          <Button onClick={() => router.push("/profile")}>
            Compléter mon profil
          </Button>
        </EmptyState>
      ) : (
        <>
          <div className="relative max-w-md">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Rechercher une matière"
              aria-label="Rechercher une matière"
              className="h-10 bg-card pl-9"
            />
          </div>
          {visible.length === 0 ? (
            <EmptyState
              icon={Search}
              title="Aucune matière ne correspond"
              description={`Rien pour « ${query.trim()} ».`}
            />
          ) : (
            <ul className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {visible.map((subject) => (
                <li key={subject._id}>
                  <button
                    type="button"
                    onClick={() => choose(subject)}
                    className="flex w-full items-center gap-4 rounded-xl border bg-card p-4 text-left transition-colors hover:border-primary/50"
                  >
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-link">
                      <GraduationCap className="h-5 w-5" />
                    </span>
                    <span className="min-w-0">
                      <span className="block truncate font-medium">
                        {subject.name}
                      </span>
                      <span className="text-sm text-muted-foreground">
                        {subject.mentorCount} mentor
                        {subject.mentorCount > 1 ? "s" : ""}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </Page>
  );
}
