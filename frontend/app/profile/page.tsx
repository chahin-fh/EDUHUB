"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Camera, ExternalLink, Loader2 } from "lucide-react";
import { toast } from "sonner";
import EmailVerificationBanner from "@/components/email-verification-banner";
import {
  ErrorState,
  Page,
  PageHeader,
  PageLoader,
} from "@/components/layout/page";
import ProfileSubjects, {
  type SubjectChoice,
} from "@/components/profile-subjects";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Progress } from "@/components/ui/progress";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { useAvatarUpload } from "@/hooks/use-avatar-upload";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { api, errorMessage } from "@/lib/api";
import { displayName, initials } from "@/lib/utils";

const EMPTY_FORM = {
  firstName: "",
  lastName: "",
  email: "",
  phone: "",
  birthdate: "",
  city: "",
  country: "",
  github: "",
  linkedin: "",
  about: "",
};
type FormField = keyof typeof EMPTY_FORM;

const toChoices = (
  items: { subject: any; level: string }[] | undefined,
  level: string
): SubjectChoice[] =>
  (items || [])
    // Une matière supprimée peut laisser une référence vide
    .filter((item) => item.subject)
    .map((item) => ({
      subjectId: item.subject._id || item.subject,
      level: item.level || level,
    }));

export default function ProfilePage() {
  const user = useRequireAuth();
  const { updateUser } = useAuth();
  const avatar = useAvatarUpload();
  const [form, setForm] = useState(EMPTY_FORM);
  const [teaching, setTeaching] = useState<SubjectChoice[]>([]);
  const [learning, setLearning] = useState<SubjectChoice[]>([]);
  const [subjects, setSubjects] = useState<{ _id: string; name: string }[]>([]);
  const [savedState, setSavedState] = useState("");
  const [loaded, setLoaded] = useState(false);
  const [loadError, setLoadError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);

  const fill = (data: any) => {
    const nextForm = Object.fromEntries(
      Object.keys(EMPTY_FORM).map((key) => [key, data[key] || ""])
    ) as typeof EMPTY_FORM;
    nextForm.about = data.bio || "";
    const nextTeaching = toChoices(
      data.monitorProfile?.expertise,
      "Intermédiaire"
    );
    const nextLearning = toChoices(data.learningGoals, "Débutant");
    setForm(nextForm);
    setTeaching(nextTeaching);
    setLearning(nextLearning);
    setSavedState(JSON.stringify([nextForm, nextTeaching, nextLearning]));
  };

  // Chargé une seule fois : changer de photo ne doit pas effacer la saisie
  const userId = user?.id;
  useEffect(() => {
    if (!userId) return;
    let active = true;
    Promise.all([api("/api/users/profile"), api("/api/subjects")])
      .then(([profile, subjectList]) => {
        if (!active) return;
        fill(profile);
        setSubjects(subjectList);
        setLoadError("");
        setLoaded(true);
      })
      .catch((err) => {
        if (active) {
          setLoadError(errorMessage(err, "Impossible de charger le profil."));
        }
      });
    return () => {
      active = false;
    };
  }, [userId, attempt]);

  const dirty =
    loaded && JSON.stringify([form, teaching, learning]) !== savedState;

  useEffect(() => {
    if (!dirty) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);

  if (loadError) {
    return (
      <Page>
        <ErrorState
          message={loadError}
          onRetry={() => setAttempt((n) => n + 1)}
        />
      </Page>
    );
  }
  if (!user || !loaded) return <PageLoader />;

  const save = async () => {
    setSaving(true);
    try {
      const toPayload = (items: SubjectChoice[]) =>
        items.map((item) => ({ subject: item.subjectId, level: item.level }));
      const data = await api("/api/users/profile", {
        method: "PUT",
        body: {
          ...form,
          expertise: toPayload(teaching),
          learningGoals: toPayload(learning),
        },
      });
      updateUser(data.user);
      fill(data.user);
      toast.success(
        data.emailChanged
          ? "Profil enregistré. Votre nouvelle adresse email doit être vérifiée."
          : "Profil enregistré."
      );
    } catch (err) {
      toast.error(errorMessage(err, "Le profil n'a pas été enregistré."));
    } finally {
      setSaving(false);
    }
  };

  const steps: [string, boolean][] = [
    ["Ajouter une photo", !!user.avatar],
    ["Indiquer votre nom", !!(form.firstName && form.lastName)],
    ["Écrire une présentation", !!form.about],
    ["Indiquer votre ville", !!form.city],
    [
      "Choisir une matière à enseigner ou à apprendre",
      teaching.length + learning.length > 0,
    ],
  ];
  const completion = Math.round(
    (steps.filter(([, done]) => done).length / steps.length) * 100
  );
  const nextStep = steps.find(([, done]) => !done)?.[0];
  const name = displayName(user);

  const field = (
    key: FormField,
    label: string,
    props: React.ComponentProps<"input"> = {}
  ) => (
    <div className="space-y-2">
      <Label htmlFor={key}>{label}</Label>
      <Input
        id={key}
        value={form[key]}
        onChange={(event) =>
          setForm((prev) => ({ ...prev, [key]: event.target.value }))
        }
        {...props}
      />
    </div>
  );

  return (
    <Page>
      <PageHeader
        title="Mon profil"
        description="Ce que les autres étudiants voient de vous, et vos informations personnelles."
      >
        <Button asChild variant="outline">
          <Link href={`/users/${user.id}`}>
            <ExternalLink className="h-4 w-4" /> Voir mon profil public
          </Link>
        </Button>
        <Button onClick={save} disabled={saving || !dirty}>
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          Enregistrer
        </Button>
      </PageHeader>

      {user.emailVerified === false && user.role !== "admin" && (
        <EmailVerificationBanner email={user.email} />
      )}

      <div className="flex flex-col gap-6 rounded-xl border bg-card p-6 sm:flex-row sm:items-center">
        <div className="flex min-w-0 flex-1 items-center gap-4">
          <div className="relative shrink-0">
            <Avatar className="h-20 w-20">
              <AvatarImage src={user.avatar} />
              <AvatarFallback className="bg-primary text-xl font-semibold text-primary-foreground">
                {initials(name)}
              </AvatarFallback>
            </Avatar>
            <label
              title="Changer la photo"
              className="absolute -bottom-1 -right-1 flex h-8 w-8 cursor-pointer items-center justify-center rounded-full border bg-card shadow-sm transition-colors hover:bg-muted focus-within:ring-2 focus-within:ring-ring"
            >
              {avatar.uploading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Camera className="h-4 w-4" />
              )}
              <input
                type="file"
                accept="image/png,image/jpeg,image/webp,image/gif"
                className="sr-only"
                disabled={avatar.uploading}
                onChange={avatar.onFileChange}
                aria-label="Changer la photo de profil"
              />
            </label>
          </div>
          <div className="min-w-0">
            <p className="truncate text-lg font-semibold">{name}</p>
            <p className="truncate text-sm text-muted-foreground">
              {user.email}
            </p>
            <p className="text-sm text-muted-foreground">
              {user.role === "admin"
                ? "Administration"
                : user.isMonitor
                ? "Mentor"
                : "Étudiant"}
              {user.createdAt &&
                `, membre depuis ${new Date(user.createdAt).getFullYear()}`}
            </p>
          </div>
        </div>
        <div className="w-full space-y-2 sm:w-64">
          <div className="flex justify-between text-sm">
            <span>Profil complété</span>
            <span className="font-medium">{completion} %</span>
          </div>
          <Progress value={completion} aria-label="Profil complété" />
          {nextStep && (
            <p className="text-xs text-muted-foreground">
              Prochaine étape : {nextStep.toLowerCase()}
            </p>
          )}
        </div>
      </div>

      <Tabs defaultValue="personal" className="gap-6">
        <TabsList>
          <TabsTrigger value="personal">Informations</TabsTrigger>
          <TabsTrigger value="subjects">Matières</TabsTrigger>
        </TabsList>

        <TabsContent
          value="personal"
          className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2"
        >
          <Card>
            <CardHeader>
              <CardTitle>Profil public</CardTitle>
            </CardHeader>
            <CardContent className="space-y-5">
              <div className="grid gap-5 sm:grid-cols-2">
                {field("firstName", "Prénom", { autoComplete: "given-name" })}
                {field("lastName", "Nom", { autoComplete: "family-name" })}
              </div>
              <div className="space-y-2">
                <Label htmlFor="about">Présentation</Label>
                <Textarea
                  id="about"
                  rows={5}
                  value={form.about}
                  onChange={(event) =>
                    setForm((prev) => ({ ...prev, about: event.target.value }))
                  }
                  placeholder="Votre parcours, ce que vous aimez enseigner ou apprendre"
                />
              </div>
              <div className="grid gap-5 sm:grid-cols-2">
                {field("city", "Ville", { placeholder: "Tunis" })}
                {field("country", "Pays", { placeholder: "Tunisie" })}
              </div>
              {field("github", "GitHub", {
                placeholder: "https://github.com/pseudo",
              })}
              {field("linkedin", "LinkedIn", {
                placeholder: "https://linkedin.com/in/pseudo",
              })}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Coordonnées privées</CardTitle>
              <p className="text-sm text-muted-foreground">
                Visibles par vous et l&apos;administration. Votre email apparaît
                aussi dans la messagerie.
              </p>
            </CardHeader>
            <CardContent className="space-y-5">
              {field("email", "Email", { type: "email", autoComplete: "email" })}
              {field("phone", "Téléphone", { type: "tel", autoComplete: "tel" })}
              {field("birthdate", "Date de naissance", { type: "date" })}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent
          value="subjects"
          className="grid grid-cols-1 items-start gap-6 lg:grid-cols-2"
        >
          <ProfileSubjects
            title="J'enseigne"
            description="Ajouter une matière vous fait apparaître parmi les mentors."
            emptyText="Vous n'enseignez aucune matière pour l'instant."
            defaultLevel="Intermédiaire"
            subjects={subjects}
            value={teaching}
            onChange={setTeaching}
          />
          <ProfileSubjects
            title="Je veux apprendre"
            description="Vos objectifs, visibles sur votre profil."
            emptyText="Vous n'avez pas encore d'objectif."
            defaultLevel="Débutant"
            subjects={subjects}
            value={learning}
            onChange={setLearning}
          />
        </TabsContent>
      </Tabs>

      {dirty && (
        <div className="sticky bottom-4 z-20 flex items-center justify-between gap-4 rounded-xl border bg-popover p-3 pl-5 shadow-lg sm:mr-20">
          <p className="text-sm">Modifications non enregistrées</p>
          <Button size="sm" onClick={save} disabled={saving}>
            Enregistrer
          </Button>
        </div>
      )}
    </Page>
  );
}
