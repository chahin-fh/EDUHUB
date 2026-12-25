"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import { AuthShell, Field, FormMessage } from "@/components/auth-shell";
import { Button } from "@/components/ui/button";
import { api, errorMessage } from "@/lib/api";

// « Envoyez-moi un lien » : mot de passe oublié et vérification d'email
export default function EmailRequestForm({
  title,
  description,
  endpoint,
  submitLabel,
  successText,
}: {
  title: string;
  description: string;
  endpoint: string;
  submitLabel: string;
  successText: string;
}) {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [sent, setSent] = useState(false);

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setLoading(true);
    setError("");
    try {
      await api(endpoint, { method: "POST", body: { email: email.trim() } });
      setSent(true);
    } catch (err) {
      setError(errorMessage(err, "L'email n'a pas été envoyé."));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthShell
      title={title}
      description={description}
      footer={
        <Link
          href="/connexion"
          className="font-medium text-link hover:underline"
        >
          Retour à la connexion
        </Link>
      }
    >
      {sent ? (
        <FormMessage type="success">{successText}</FormMessage>
      ) : (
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
          <Button type="submit" className="h-11 w-full" disabled={loading}>
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {submitLabel}
          </Button>
        </form>
      )}
    </AuthShell>
  );
}
