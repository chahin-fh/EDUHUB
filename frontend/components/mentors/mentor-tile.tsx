import type { ReactNode } from "react";
import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { RatingStars } from "@/components/rating-stars";
import {
  displayName,
  getExpertiseLabel,
  initials,
  type ExpertiseItem,
} from "@/lib/utils";

export interface MentorSummary {
  _id: string;
  name?: string;
  username?: string;
  avatar?: string;
  bio?: string;
  monitorProfile?: {
    expertise?: ExpertiseItem[];
    verified?: boolean;
    rating?: number;
    ratingsCount?: number;
  };
}

export default function MentorTile({
  mentor,
  children,
}: {
  mentor: MentorSummary;
  children?: ReactNode;
}) {
  const name = displayName(mentor, "Mentor");
  const profile = mentor.monitorProfile;
  const subjects = (profile?.expertise || [])
    .map(getExpertiseLabel)
    .filter(Boolean);

  return (
    <article className="flex h-full flex-col rounded-xl border bg-card p-5 transition-colors hover:border-primary/40">
      <div className="flex items-start gap-3">
        <Avatar className="h-12 w-12">
          <AvatarImage src={mentor.avatar} />
          <AvatarFallback className="bg-primary/15 text-sm font-semibold text-link">
            {initials(name)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <h3 className="flex items-center gap-1.5 font-semibold">
            <Link
              href={`/users/${mentor._id}`}
              className="truncate hover:underline"
            >
              {name}
            </Link>
            {profile?.verified && (
              <BadgeCheck
                className="h-4 w-4 shrink-0 text-link"
                aria-label="Mentor vérifié"
              />
            )}
          </h3>
          <RatingStars
            initialRating={profile?.rating || 0}
            count={profile?.ratingsCount || 0}
            readonly
            size="sm"
          />
        </div>
      </div>
      <p className="mt-4 line-clamp-2 text-sm text-muted-foreground">
        {mentor.bio || "Ce mentor n'a pas encore écrit sa présentation."}
      </p>
      {subjects.length > 0 && (
        <ul className="mt-4 flex flex-wrap gap-1.5">
          {subjects.slice(0, 3).map((subject) => (
            <li
              key={subject}
              className="rounded-md bg-muted px-2 py-1 text-xs font-medium"
            >
              {subject}
            </li>
          ))}
          {subjects.length > 3 && (
            <li className="px-1 py-1 text-xs text-muted-foreground">
              +{subjects.length - 3}
            </li>
          )}
        </ul>
      )}
      <div className="mt-auto pt-5">{children}</div>
    </article>
  );
}
