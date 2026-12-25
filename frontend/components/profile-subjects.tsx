"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { NativeSelect } from "@/components/ui/native-select";

export const LEVELS = ["Débutant", "Intermédiaire", "Avancé"];

export interface SubjectChoice {
  subjectId: string;
  level: string;
}

// Liste de matières avec niveau (enseignées ou à apprendre)
export default function ProfileSubjects({
  title,
  description,
  emptyText,
  defaultLevel,
  subjects,
  value,
  onChange,
}: {
  title: string;
  description: string;
  emptyText: string;
  defaultLevel: string;
  subjects: { _id: string; name: string }[];
  value: SubjectChoice[];
  onChange: (value: SubjectChoice[]) => void;
}) {
  const [query, setQuery] = useState("");
  const search = query.trim().toLowerCase();
  const names = new Map(subjects.map((s) => [s._id, s.name]));
  const available = subjects.filter(
    (s) =>
      s.name.toLowerCase().includes(search) &&
      !value.some((item) => item.subjectId === s._id)
  );

  return (
    <Card>
      <CardHeader>
        <CardTitle>{title}</CardTitle>
        <CardDescription>{description}</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        {value.length === 0 ? (
          <p className="text-sm text-muted-foreground">{emptyText}</p>
        ) : (
          <ul className="divide-y">
            {value.map((item) => {
              const name = names.get(item.subjectId) || "Matière";
              return (
                <li
                  key={item.subjectId}
                  className="flex items-center gap-2 py-2 first:pt-0"
                >
                  <span className="min-w-0 flex-1 truncate text-sm font-medium">
                    {name}
                  </span>
                  <NativeSelect
                    aria-label={`Niveau en ${name}`}
                    value={item.level}
                    onChange={(event) =>
                      onChange(
                        value.map((v) =>
                          v.subjectId === item.subjectId
                            ? { ...v, level: event.target.value }
                            : v
                        )
                      )
                    }
                    className="h-9 w-36"
                  >
                    {LEVELS.map((level) => (
                      <option key={level}>{level}</option>
                    ))}
                  </NativeSelect>
                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    aria-label={`Retirer ${name}`}
                    onClick={() =>
                      onChange(
                        value.filter((v) => v.subjectId !== item.subjectId)
                      )
                    }
                  >
                    <X className="h-4 w-4" />
                  </Button>
                </li>
              );
            })}
          </ul>
        )}
        <div className="space-y-3">
          <Input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Ajouter une matière"
            aria-label="Rechercher une matière à ajouter"
          />
          <div className="flex max-h-44 flex-wrap gap-2 overflow-y-auto p-0.5">
            {available.map((subject) => (
              <button
                key={subject._id}
                type="button"
                onClick={() => {
                  onChange([
                    ...value,
                    { subjectId: subject._id, level: defaultLevel },
                  ]);
                  setQuery("");
                }}
                className="inline-flex items-center gap-1 rounded-md border px-2.5 py-1.5 text-sm transition-colors hover:border-primary/50 hover:bg-primary/5"
              >
                <Plus className="h-3.5 w-3.5 text-link" />
                {subject.name}
              </button>
            ))}
            {available.length === 0 && (
              <p className="text-sm text-muted-foreground">
                {search
                  ? "Aucune matière ne correspond."
                  : "Toutes les matières sont déjà ajoutées."}
              </p>
            )}
          </div>
        </div>
      </CardContent>
    </Card>
  );
}
