"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { AuthShell, Field, FormMessage } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { api, errorMessage } from "@/lib/api";

export default function LoginPage() {
  const { login, user, isAuthenticated } = useAuth();
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  // Déjà connecté, ou connexion réussie
  useEffect(() => {
    if (isAuthenticated) {
      router.replace(user?.role === "admin" ? "/admin" : "/dashboard");
    }
  }, [isAuthenticated, user?.role, router]);

  if (isAuthenticated) return null;

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      const { token } = await api<{ token: string }>("/api/auth/connexion", {
        method: "POST",
        body: { email: email.trim(), password },
      });
      // Profil complet (matières, rôle), avec le nouveau token
      localStorage.setItem("authToken", token);
      login(token, await api("/api/auth/me"));
    } catch (err) {
      localStorage.removeItem("authToken");
      setError(errorMessage(err, "La connexion a échoué."));
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Se connecter"
      description="Retrouvez vos cours, vos messages et vos sessions."
      footer={
        <>
          Pas encore de compte ?{" "}
          <Link
            href="/inscription"
            className="font-medium text-link hover:underline"
          >
            Créer un compte
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-5">
        {error && <FormMessage type="error">{error}</FormMessage>}
        <Field
          label="Email"
          type="email"
          autoComplete="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
        <Field
          label="Mot de passe"
          type="password"
          autoComplete="current-password"
          required
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          action={
            <Link
              href="/mot-de-passe-oublie"
              className="text-sm text-link hover:underline"
            >
              Mot de passe oublié ?
            </Link>
          }
        />
        <Button type="submit" className="h-11 w-full" disabled={loading}>
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          Se connecter
        </Button>
      </form>
    </AuthShell>
  );
}
