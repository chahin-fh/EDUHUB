"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useParams } from "next/navigation";
import { Loader2 } from "lucide-react";
import { AuthShell, Field, FormMessage } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import { api, errorMessage } from "@/lib/api";

export default function ResetPasswordPage() {
  const { token } = useParams<{ token: string }>();
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [done, setDone] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (password !== confirm) {
      setError("Les deux mots de passe sont différents.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      await api("/api/auth/reset-password", {
        method: "POST",
        body: { token, newPassword: password },
      });
      setDone(true);
    } catch (err) {
      setError(errorMessage(err, "Le mot de passe n'a pas été modifié."));
    } finally {
      setLoading(false);
    }
  };

  if (done) {
    return (
      <AuthShell
        title="Mot de passe modifié"
        description="Vous pouvez vous connecter avec votre nouveau mot de passe."
      >
        <Button asChild className="h-11 w-full">
          <Link href="/connexion">Se connecter</Link>
        </Button>
      </AuthShell>
    );
  }

  return (
    <AuthShell
      title="Choisir un nouveau mot de passe"
      footer={
        <Link
          href="/mot-de-passe-oublie"
          className="font-medium text-link hover:underline"
        >
          Demander un nouveau lien
        </Link>
      }
    >
      <form onSubmit={submit} className="space-y-5">
        {error && <FormMessage type="error">{error}</FormMessage>}
        <Field
          label="Nouveau mot de passe"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          hint="8 caractères minimum."
          value={password}
          onChange={(event) => setPassword(event.target.value)}
        />
        <Field
          label="Confirmer le mot de passe"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          value={confirm}
          onChange={(event) => setConfirm(event.target.value)}
        />
        <Button type="submit" className="h-11 w-full" disabled={loading}>
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          Enregistrer
        </Button>
      </form>
    </AuthShell>
  );
}
