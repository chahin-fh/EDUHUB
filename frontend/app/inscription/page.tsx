"use client";

import { useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { AuthShell, Field, FormMessage } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/contexts/AuthContext";
import { api, errorMessage } from "@/lib/api";

export default function RegisterPage() {
  const { user, isAuthenticated } = useAuth();
  const router = useRouter();
  const [form, setForm] = useState({
    name: "",
    email: "",
    password: "",
    confirm: "",
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState<{ emailSent: boolean } | null>(null);

  useEffect(() => {
    if (isAuthenticated) {
      router.replace(user?.role === "admin" ? "/admin" : "/dashboard");
    }
  }, [isAuthenticated, user?.role, router]);

  if (isAuthenticated) return null;

  if (result) {
    return (
      <AuthShell
        title="Votre compte est créé"
        description={
          result.emailSent ? (
            <>
              Un lien de vérification a été envoyé à{" "}
              <strong className="font-medium text-foreground">
                {form.email}
              </strong>
              . Il est valable 24 heures.
            </>
          ) : (
            "L'email de vérification n'a pas pu être envoyé. Connectez-vous, puis demandez un nouvel envoi depuis votre tableau de bord."
          )
        }
      >
        <Button asChild className="h-11 w-full">
          <Link href="/connexion">Se connecter</Link>
        </Button>
      </AuthShell>
    );
  }

  const field = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
      setForm((prev) => ({ ...prev, [key]: event.target.value })),
    required: true,
  });

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (form.password !== form.confirm) {
      setError("Les deux mots de passe sont différents.");
      return;
    }
    setLoading(true);
    setError("");
    try {
      const data = await api("/api/auth/inscription", {
        method: "POST",
        body: {
          username: form.name.trim(),
          email: form.email.trim(),
          password: form.password,
        },
      });
      setResult({ emailSent: !!data.emailSent });
    } catch (err) {
      setError(errorMessage(err, "L'inscription a échoué."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title="Créer un compte"
      description="Gratuit, pour apprendre comme pour enseigner."
      footer={
        <>
          Déjà inscrit ?{" "}
          <Link
            href="/connexion"
            className="font-medium text-link hover:underline"
          >
            Se connecter
          </Link>
        </>
      }
    >
      <form onSubmit={submit} className="space-y-5">
        {error && <FormMessage type="error">{error}</FormMessage>}
        <Field label="Nom" autoComplete="name" {...field("name")} />
        <Field
          label="Email"
          type="email"
          autoComplete="email"
          {...field("email")}
        />
        <Field
          label="Mot de passe"
          type="password"
          autoComplete="new-password"
          minLength={8}
          hint="8 caractères minimum."
          {...field("password")}
        />
        <Field
          label="Confirmer le mot de passe"
          type="password"
          autoComplete="new-password"
          minLength={8}
          {...field("confirm")}
        />
        <Button type="submit" className="h-11 w-full" disabled={loading}>
          {loading && <Loader2 className="h-4 w-4 animate-spin" />}
          Créer mon compte
        </Button>
        <p className="text-xs text-muted-foreground">
          En créant un compte, vous acceptez les{" "}
          <Link href="/conditions" className="text-link hover:underline">
            conditions d&apos;utilisation
          </Link>{" "}
          et la{" "}
          <Link href="/privacy" className="text-link hover:underline">
            politique de confidentialité
          </Link>
          .
        </p>
      </form>
    </AuthShell>
  );
}
