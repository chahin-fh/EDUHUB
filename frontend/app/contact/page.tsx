"use client";

import { useState, type FormEvent } from "react";
import { Loader2 } from "lucide-react";
import { Field, FormMessage } from "@/components/auth-shell";
import { Page, PageHeader } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { api, errorMessage } from "@/lib/api";

const EMPTY = { name: "", email: "", subject: "", message: "" };

const HOURS = [
  ["Lundi au vendredi", "9 h à 18 h"],
  ["Samedi", "10 h à 14 h"],
  ["Dimanche", "Fermé"],
];

export default function ContactPage() {
  const [form, setForm] = useState(EMPTY);
  const [sending, setSending] = useState(false);
  const [status, setStatus] = useState<{
    type: "error" | "success";
    text: string;
  } | null>(null);

  const field = (key: keyof typeof EMPTY) => ({
    value: form[key],
    onChange: (
      event: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>
    ) => setForm((prev) => ({ ...prev, [key]: event.target.value })),
    required: true,
  });

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    setSending(true);
    setStatus(null);
    try {
      await api("/api/contact", { method: "POST", body: form });
      setForm(EMPTY);
      setStatus({
        type: "success",
        text: "Message envoyé. Nous vous répondrons par email.",
      });
    } catch (err) {
      setStatus({
        type: "error",
        text: errorMessage(err, "Le message n'a pas été envoyé."),
      });
    } finally {
      setSending(false);
    }
  };

  return (
    <Page>
      <PageHeader
        title="Contact"
        description="Une question, un problème ou une idée ? Écrivez-nous."
      />
      <div className="grid grid-cols-1 items-start gap-10 lg:grid-cols-[minmax(0,1fr)_18rem]">
        <form
          onSubmit={submit}
          className="space-y-5 rounded-xl border bg-card p-6"
        >
          {status && <FormMessage type={status.type}>{status.text}</FormMessage>}
          <div className="grid gap-5 sm:grid-cols-2">
            <Field label="Nom" autoComplete="name" {...field("name")} />
            <Field
              label="Email"
              type="email"
              autoComplete="email"
              {...field("email")}
            />
          </div>
          <Field label="Sujet" {...field("subject")} />
          <div className="space-y-2">
            <Label htmlFor="message">Message</Label>
            <Textarea id="message" rows={6} {...field("message")} />
          </div>
          <Button type="submit" disabled={sending}>
            {sending && <Loader2 className="h-4 w-4 animate-spin" />}
            Envoyer
          </Button>
        </form>

        <div className="space-y-8 text-sm">
          <section>
            <h2 className="font-semibold">Coordonnées</h2>
            <ul className="mt-3 space-y-2 text-muted-foreground">
              <li>
                <a
                  href="mailto:malekfhima1@gmail.com"
                  className="text-link hover:underline"
                >
                  malekfhima1@gmail.com
                </a>
              </li>
              <li>
                <a href="tel:+21625992977" className="text-link hover:underline">
                  +216 25 992 977
                </a>
              </li>
              <li>4070 M&apos;saken, Sousse, Tunisie</li>
            </ul>
          </section>
          <section>
            <h2 className="font-semibold">Horaires</h2>
            <dl className="mt-3 space-y-2">
              {HOURS.map(([day, hours]) => (
                <div key={day} className="flex justify-between gap-4">
                  <dt className="text-muted-foreground">{day}</dt>
                  <dd>{hours}</dd>
                </div>
              ))}
            </dl>
          </section>
        </div>
      </div>
    </Page>
  );
}
