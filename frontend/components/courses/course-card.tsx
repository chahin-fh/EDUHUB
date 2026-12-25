import Link from "next/link";
import {
  BarChart3,
  BookOpen,
  Briefcase,
  Code2,
  Languages,
  Megaphone,
  Palette,
  Star,
  type LucideIcon,
} from "lucide-react";
import {
  courseAuthor,
  courseFile,
  courseTitle,
  fileExtension,
  isPublished,
  priceLabel,
  statusLabel,
  type Course,
} from "@/lib/courses";
import { cn, displayName } from "@/lib/utils";

// La couleur et l'icône identifient la catégorie
const CATEGORY_STYLES: Record<string, { icon: LucideIcon; className: string }> =
  {
    "Développement Web": {
      icon: Code2,
      className: "bg-blue-500/15 text-blue-700 dark:text-blue-300",
    },
    "Data Science": {
      icon: BarChart3,
      className: "bg-teal-500/15 text-teal-700 dark:text-teal-300",
    },
    Design: {
      icon: Palette,
      className: "bg-pink-500/15 text-pink-700 dark:text-pink-300",
    },
    Business: {
      icon: Briefcase,
      className: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
    },
    Marketing: {
      icon: Megaphone,
      className: "bg-orange-500/15 text-orange-700 dark:text-orange-300",
    },
    Langues: {
      icon: Languages,
      className: "bg-violet-500/15 text-violet-700 dark:text-violet-300",
    },
  };

export default function CourseCard({ course }: { course: Course }) {
  const style = CATEGORY_STYLES[course.category || ""] || {
    icon: BookOpen,
    className: "bg-slate-500/15 text-slate-700 dark:text-slate-300",
  };
  const Icon = style.icon;
  const file = courseFile(course);
  const lessons = (course.modules || []).reduce(
    (sum, mod) => sum + mod.lessons.length,
    0
  );

  return (
    <article className="group relative flex h-full flex-col rounded-xl border bg-card p-5 transition-colors hover:border-primary/40">
      <div className="flex items-start justify-between gap-3">
        <span
          className={cn(
            "flex h-11 w-11 items-center justify-center rounded-lg",
            style.className
          )}
        >
          <Icon className="h-5 w-5" aria-hidden />
        </span>
        <span className="text-sm font-semibold">
          {isPublished(course) ? (
            priceLabel(course.price)
          ) : (
            <span className="rounded-md bg-amber-500/15 px-2 py-1 text-xs text-amber-700 dark:text-amber-300">
              {statusLabel(course.status)}
            </span>
          )}
        </span>
      </div>
      <h3 className="mt-4 line-clamp-2 font-semibold leading-snug">
        <Link
          href={`/cours/${course._id}`}
          className="after:absolute after:inset-0 after:rounded-xl group-hover:underline"
        >
          {courseTitle(course)}
        </Link>
      </h3>
      <p className="mt-1 text-sm text-muted-foreground">
        {displayName(courseAuthor(course), "Auteur inconnu")}
      </p>
      <p className="mt-3 line-clamp-2 text-sm text-muted-foreground">
        {course.description}
      </p>
      <div className="mt-auto flex flex-wrap items-center gap-x-3 gap-y-1 pt-5 text-xs text-muted-foreground">
        {[
          course.category,
          course.level,
          file && fileExtension(file),
          lessons > 0 && `${lessons} leçon${lessons > 1 ? "s" : ""}`,
        ]
          .filter(Boolean)
          .map((label) => (
            <span key={String(label)}>{label}</span>
          ))}
        {!!course.rating && (
          <span className="flex items-center gap-1 font-medium text-foreground">
            <Star className="h-3.5 w-3.5 fill-amber-500 text-amber-500" />
            {course.rating.toLocaleString("fr-FR", {
              maximumFractionDigits: 1,
            })}
            <span className="font-normal text-muted-foreground">
              ({course.reviewsCount || 0})
            </span>
          </span>
        )}
      </div>
    </article>
  );
}
