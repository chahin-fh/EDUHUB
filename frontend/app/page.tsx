"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowRight, Search } from "lucide-react";
import CourseCard from "@/components/courses/course-card";
import Footer from "@/components/footer";
import MentorTile, {
  type MentorSummary,
} from "@/components/mentors/mentor-tile";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { api } from "@/lib/api";
import type { Course } from "@/lib/courses";

interface HomeStats {
  users: number;
  monitors: number;
  courses: number;
  subjects: number;
}

interface SubjectSummary {
  _id: string;
  name: string;
  mentorCount: number;
}

const steps = [
  {
    title: "Choisissez une matière",
    text: "Chaque matière montre les étudiants qui l'enseignent, leur niveau et les avis reçus.",
  },
  {
    title: "Demandez une session",
    text: "Votre demande part en un clic. Dès qu'elle est acceptée, une conversation s'ouvre.",
  },
  {
    title: "Travaillez ensemble",
    text: "Messages, appels audio ou vidéo et partage d'écran, directement dans EduHub.",
  },
];

const container = "mx-auto max-w-6xl px-4 sm:px-6 lg:px-8";

export default function Home() {
  const { isAuthenticated } = useAuth();
  const router = useRouter();
  const [query, setQuery] = useState("");
  const [stats, setStats] = useState<HomeStats | null>(null);
  const [subjects, setSubjects] = useState<SubjectSummary[]>([]);
  const [mentors, setMentors] = useState<MentorSummary[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);

  useEffect(() => {
    // Chaque bloc est facultatif : s'il échoue, il n'est simplement pas affiché
    api("/api/stats/home")
      .then((data) => setStats(data.stats))
      .catch(() => undefined);
    api("/api/matching/subjects")
      .then((data) =>
        setSubjects(
          data.subjects.sort(
            (a: SubjectSummary, b: SubjectSummary) =>
              b.mentorCount - a.mentorCount
          )
        )
      )
      .catch(() => undefined);
    api("/api/usersList/public?limit=3")
      .then((data) => setMentors(data.users))
      .catch(() => undefined);
    api("/api/courses")
      .then((data) => setCourses(data.courses.slice(0, 3)))
      .catch(() => undefined);
  }, []);

  const search = (event: FormEvent) => {
    event.preventDefault();
    const value = query.trim();
    router.push(
      value ? `/mentors?q=${encodeURIComponent(value)}` : "/mentors"
    );
  };

  const figures = stats
    ? ([
        ["étudiants", stats.users],
        ["mentors", stats.monitors],
        ["cours", stats.courses],
        ["matières", stats.subjects],
      ] as const)
    : [];

  return (
    <div>
      <section className="bg-hero text-white">
        <div className={`${container} py-16 sm:py-24`}>
          <h1 className="max-w-3xl text-4xl font-bold leading-[1.1] tracking-tight sm:text-5xl">
            Apprenez avec un étudiant qui maîtrise déjà la matière
          </h1>
          <p className="mt-5 max-w-xl text-lg text-white/80">
            EduHub met en relation ceux qui bloquent sur un sujet et ceux qui
            savent l&apos;expliquer.
          </p>
          <form onSubmit={search} className="mt-8 flex max-w-xl gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={query}
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Quelle matière ?"
                aria-label="Rechercher un mentor par matière ou par nom"
                className="h-12 w-full rounded-lg border-0 bg-card pl-12 pr-4 text-base text-foreground placeholder:text-muted-foreground"
              />
            </div>
            <Button
              type="submit"
              className="h-12 bg-white px-5 text-blue-900 hover:bg-white/90"
            >
              Chercher
            </Button>
          </form>
          {subjects.length > 0 && (
            <ul className="mt-5 flex flex-wrap gap-2">
              {subjects.slice(0, 5).map((subject) => (
                <li key={subject._id}>
                  <Link
                    href={`/mentors?subject=${encodeURIComponent(
                      subject.name
                    )}`}
                    className="block rounded-md border border-white/25 px-3 py-1.5 text-sm transition-colors hover:bg-white/10"
                  >
                    {subject.name}
                  </Link>
                </li>
              ))}
            </ul>
          )}
          {figures.length > 0 && (
            <dl className="mt-12 flex flex-wrap gap-x-10 gap-y-4 border-t border-white/20 pt-6">
              {figures.map(([label, value]) => (
                <div key={label} className="flex items-baseline gap-2">
                  <dd className="order-first text-2xl font-bold">
                    {value.toLocaleString("fr-FR")}
                  </dd>
                  <dt className="text-sm text-white/75">{label}</dt>
                </div>
              ))}
            </dl>
          )}
        </div>
      </section>

      <div className={`${container} space-y-20 py-16 sm:py-20`}>
        <section>
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
            De la question à la session
          </h2>
          <ol className="mt-8 grid gap-8 md:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className="border-t-2 border-primary pt-5">
                <h3 className="font-semibold">
                  {index + 1}. {step.title}
                </h3>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">
                  {step.text}
                </p>
              </li>
            ))}
          </ol>
        </section>

        {mentors.length > 0 && (
          <section>
            <div className="flex items-end justify-between gap-4">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Des mentors disponibles
              </h2>
              <Button asChild variant="ghost" className="text-link">
                <Link href="/mentors">
                  Tous les mentors <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {mentors.map((mentor) => (
                <MentorTile key={mentor._id} mentor={mentor} />
              ))}
            </div>
          </section>
        )}

        {courses.length > 0 && (
          <section>
            <div className="flex items-end justify-between gap-4">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                Derniers cours
              </h2>
              <Button asChild variant="ghost" className="text-link">
                <Link href="/cours">
                  Tous les cours <ArrowRight className="h-4 w-4" />
                </Link>
              </Button>
            </div>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {courses.map((course) => (
                <CourseCard key={course._id} course={course} />
              ))}
            </div>
          </section>
        )}

        <section className="flex flex-col items-start gap-6 rounded-2xl bg-hero p-8 text-white sm:p-10 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-2xl font-bold tracking-tight">
              Vous maîtrisez une matière ?
            </h2>
            <p className="mt-2 max-w-lg text-white/80">
              Ajoutez-la à votre profil : les étudiants qui en ont besoin
              pourront vous demander une session.
            </p>
          </div>
          <Button
            asChild
            size="lg"
            className="bg-white text-blue-900 hover:bg-white/90"
          >
            <Link href={isAuthenticated ? "/profile" : "/inscription"}>
              {isAuthenticated ? "Compléter mon profil" : "Créer un compte"}
            </Link>
          </Button>
        </section>
      </div>
      <Footer />
    </div>
  );
}
