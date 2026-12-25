import Link from "next/link";
import { Button } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-6 text-center">
      <p className="text-sm font-semibold text-link">Erreur 404</p>
      <h1 className="mt-2 text-3xl font-bold tracking-tight">
        Cette page n&apos;existe pas
      </h1>
      <p className="mt-3 max-w-md text-muted-foreground">
        Le lien est peut-être incomplet, ou la page a été déplacée.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Button asChild>
          <Link href="/">Retour à l&apos;accueil</Link>
        </Button>
        <Button asChild variant="outline">
          <Link href="/cours">Voir les cours</Link>
        </Button>
      </div>
    </div>
  );
}
