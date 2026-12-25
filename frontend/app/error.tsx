"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";

export default function ErrorPage({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
      <h1 className="text-2xl font-bold tracking-tight">
        Cette page n&apos;a pas pu s&apos;afficher
      </h1>
      <p className="mt-3 max-w-md text-muted-foreground">
        Réessayez. Si le problème continue, rechargez la page ou revenez plus
        tard.
      </p>
      <Button onClick={reset} className="mt-6">
        Réessayer
      </Button>
    </div>
  );
}
