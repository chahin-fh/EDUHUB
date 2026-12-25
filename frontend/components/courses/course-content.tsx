"use client";

import { useState } from "react";
import {
  CheckCircle2,
  ChevronDown,
  Circle,
  ClipboardList,
  FileText,
  HelpCircle,
  Link2,
  Loader2,
  Lock,
  PlayCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import type { CourseModule, Lesson } from "@/lib/courses";
import { cn, mediaUrl } from "@/lib/utils";

const LESSON_ICONS = {
  video: PlayCircle,
  text: FileText,
  quiz: HelpCircle,
  assignment: ClipboardList,
};

// Lien YouTube ou Vimeo → adresse du lecteur intégré
function embedUrl(url: string) {
  const youtube = url.match(
    /(?:youtube(?:-nocookie)?\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/
  );
  if (youtube) return `https://www.youtube-nocookie.com/embed/${youtube[1]}`;
  const vimeo = url.match(/vimeo\.com\/(?:video\/)?(\d+)/);
  if (vimeo) return `https://player.vimeo.com/video/${vimeo[1]}`;
  return null;
}

function LessonBody({ lesson }: { lesson: Lesson }) {
  const video = mediaUrl(lesson.videoUrl);
  const embed = video && embedUrl(video);
  const resources = (lesson.resources || []).filter((r) => mediaUrl(r.url));

  if (!video && !lesson.content && resources.length === 0) {
    return (
      <p className="text-sm text-muted-foreground">
        L&apos;auteur n&apos;a pas encore ajouté de contenu à cette leçon.
      </p>
    );
  }
  return (
    <div className="space-y-4">
      {embed ? (
        <iframe
          src={embed}
          title={lesson.title}
          allow="accelerometer; encrypted-media; gyroscope; picture-in-picture"
          allowFullScreen
          loading="lazy"
          className="aspect-video w-full rounded-lg border bg-black"
        />
      ) : (
        video && (
          <video
            src={video}
            controls
            preload="metadata"
            className="aspect-video w-full rounded-lg bg-black"
          />
        )
      )}
      {lesson.content && (
        <p className="whitespace-pre-wrap text-sm leading-relaxed [overflow-wrap:anywhere]">
          {lesson.content}
        </p>
      )}
      {resources.length > 0 && (
        <ul className="space-y-1">
          {resources.map((resource) => (
            <li key={resource.url}>
              <a
                href={mediaUrl(resource.url)}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 text-sm text-link hover:underline"
              >
                <Link2 className="h-4 w-4" />
                {resource.name || resource.url}
              </a>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

export default function CourseContent({
  modules,
  completed,
  updating,
  onToggle,
}: {
  modules: CourseModule[];
  completed: Set<string>;
  updating: string | null;
  // Absent si l'utilisateur n'est pas inscrit : pas de suivi de progression
  onToggle?: (moduleId: string, lessonId: string, done: boolean) => void;
}) {
  const [openLesson, setOpenLesson] = useState<string | null>(null);

  return (
    <div className="space-y-6">
      {modules.map((mod, index) => (
        <section key={mod._id}>
          <h3 className="font-semibold">
            {index + 1}. {mod.title}
          </h3>
          {mod.description && (
            <p className="mt-1 text-sm text-muted-foreground">
              {mod.description}
            </p>
          )}
          <ul className="mt-3 divide-y rounded-lg border">
            {mod.lessons.map((lesson) => {
              const key = `${mod._id}:${lesson._id}`;
              const isDone = completed.has(key);
              const isOpen = openLesson === key;
              const Icon = LESSON_ICONS[lesson.type || "video"] || FileText;
              return (
                <li key={lesson._id}>
                  <button
                    type="button"
                    disabled={lesson.locked}
                    aria-expanded={lesson.locked ? undefined : isOpen}
                    onClick={() => setOpenLesson(isOpen ? null : key)}
                    className="flex w-full items-center gap-3 px-4 py-3 text-left text-sm transition-colors enabled:hover:bg-muted disabled:text-muted-foreground"
                  >
                    {isDone ? (
                      <CheckCircle2
                        className="h-5 w-5 shrink-0 text-green-600 dark:text-green-400"
                        aria-label="Terminée"
                      />
                    ) : (
                      <Icon className="h-5 w-5 shrink-0 text-muted-foreground" />
                    )}
                    <span className="min-w-0 flex-1 font-medium">
                      {lesson.title}
                    </span>
                    {!onToggle && lesson.isFree && (
                      <span className="text-xs font-medium text-green-700 dark:text-green-300">
                        Accès libre
                      </span>
                    )}
                    {!!lesson.duration && (
                      <span className="text-xs text-muted-foreground">
                        {Math.round(lesson.duration)} min
                      </span>
                    )}
                    {lesson.locked ? (
                      <Lock
                        className="h-4 w-4"
                        aria-label="Réservée aux inscrits"
                      />
                    ) : (
                      <ChevronDown
                        className={cn(
                          "h-4 w-4 text-muted-foreground transition-transform",
                          isOpen && "rotate-180"
                        )}
                      />
                    )}
                  </button>
                  {isOpen && !lesson.locked && (
                    <div className="space-y-4 border-t bg-muted/40 p-4">
                      <LessonBody lesson={lesson} />
                      {onToggle && (
                        <Button
                          size="sm"
                          variant={isDone ? "outline" : "default"}
                          disabled={updating !== null}
                          onClick={() => onToggle(mod._id, lesson._id, !isDone)}
                        >
                          {updating === key ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : isDone ? (
                            <Circle className="h-4 w-4" />
                          ) : (
                            <CheckCircle2 className="h-4 w-4" />
                          )}
                          {isDone
                            ? "Marquer comme non terminée"
                            : "Marquer comme terminée"}
                        </Button>
                      )}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      ))}
    </div>
  );
}
