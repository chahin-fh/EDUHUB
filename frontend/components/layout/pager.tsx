"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/button";

// Numéros affichés : première, dernière et voisines de la page courante
function visiblePages(page: number, total: number): (number | "…")[] {
  const wanted = Array.from(new Set([1, page - 1, page, page + 1, total]))
    .filter((n) => n >= 1 && n <= total)
    .sort((a, b) => a - b);
  return wanted.flatMap((n, i) =>
    i > 0 && n - wanted[i - 1] > 1 ? ["…" as const, n] : [n]
  );
}

export default function Pager({
  page,
  pages,
  onChange,
}: {
  page: number;
  pages: number;
  onChange: (page: number) => void;
}) {
  if (pages <= 1) return null;
  const go = (next: number) => {
    onChange(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };
  return (
    <nav
      aria-label="Pagination"
      className="flex items-center justify-center gap-1"
    >
      <Button
        variant="outline"
        size="icon"
        disabled={page <= 1}
        onClick={() => go(page - 1)}
        aria-label="Page précédente"
      >
        <ChevronLeft className="h-4 w-4" />
      </Button>
      {visiblePages(page, pages).map((item, index) =>
        item === "…" ? (
          <span key={`gap-${index}`} className="px-1 text-muted-foreground">
            …
          </span>
        ) : (
          <Button
            key={item}
            variant={item === page ? "default" : "ghost"}
            size="icon"
            onClick={() => go(item)}
            aria-label={`Page ${item}`}
            aria-current={item === page ? "page" : undefined}
          >
            {item}
          </Button>
        )
      )}
      <Button
        variant="outline"
        size="icon"
        disabled={page >= pages}
        onClick={() => go(page + 1)}
        aria-label="Page suivante"
      >
        <ChevronRight className="h-4 w-4" />
      </Button>
    </nav>
  );
}
