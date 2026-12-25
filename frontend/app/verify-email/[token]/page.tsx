"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { AuthShell } from "@/components/auth-shell";
import { PageLoader } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { api, errorMessage } from "@/lib/api";

export default function VerifyEmailPage() {
  const { token } = useParams<{ token: string }>();
  const { isLoading, isAuthenticated, updateUser } = useAuth();
  const [status, setStatus] = useState<"loading" | "done" | "error">("loading");
  const [error, setError] = useState("");
  // Le lien ne sert qu'une fois : un second appel échouerait à tort
  const requested = useRef(false);

  useEffect(() => {
    if (requested.current) return;
    requested.current = true;
    api(`/api/auth/verify-email/${token}`)
      .then(() => setStatus("done"))
      .catch((err) => {
        setError(errorMessage(err, "La vérification a échoué."));
        setStatus("error");
      });
  }, [token]);

  useEffect(() => {
    if (status === "done" && !isLoading) updateUser({ emailVerified: true });
    // updateUser change à chaque rendu : seule la réussite compte
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [status, isLoading]);

  if (status === "loading") return <PageLoader />;

  if (status === "error") {
    return (
      <AuthShell title="Lien non valide" description={error}>
        <Button asChild className="h-11 w-full">
          <Link href="/resend-verification">Recevoir un nouveau lien</Link>
        </Button>
      </AuthShell>
    );
  }
  return (
    <AuthShell
      title="Email vérifié"
      description="Toutes les fonctionnalités d'EduHub vous sont ouvertes."
    >
      <Button asChild className="h-11 w-full">
        <Link href={isAuthenticated ? "/dashboard" : "/connexion"}>
          {isAuthenticated ? "Aller au tableau de bord" : "Se connecter"}
        </Link>
      </Button>
    </AuthShell>
  );
}
