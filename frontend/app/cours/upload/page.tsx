"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, FileUp, Loader2, X } from "lucide-react";
import { toast } from "sonner";
import { Field, FormMessage } from "@/components/auth-shell";
import { Page, PageHeader, PageLoader } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Textarea } from "@/components/ui/textarea";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { api, errorMessage } from "@/lib/api";
import { formatFileSize } from "@/lib/courses";
import { cn } from "@/lib/utils";

// Vérification par extension : le type MIME annoncé par le navigateur est
// souvent vide ou générique (fichiers Access notamment).
const EXTENSIONS = [
  ".pdf",
  ".ppt",
  ".pptx",
  ".doc",
  ".docx",
  ".xls",
  ".xlsx",
  ".mdb",
  ".accdb",
];
const MAX_FILE_SIZE = 50 * 1024 * 1024;

// Valeurs acceptées par le modèle Course
const CATEGORIES = [
  "Développement Web",
  "Data Science",
  "Design",
  "Business",
  "Marketing",
  "Langues",
  "Autre",
];
const LEVELS = ["Débutant", "Intermédiaire", "Avancé"];
const LANGUAGES = [
  "Français",
  "Arabe",
  "Anglais",
  "Espagnol",
  "Allemand",
  "Italien",
  "Autre",
];

export default function UploadCoursePage() {
  const user = useRequireAuth();
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [form, setForm] = useState({
    courseName: "",
    description: "",
    category: "",
    level: "",
    language: "Français",
    price: "",
  });
  const [file, setFile] = useState<File | null>(null);
  const [dragging, setDragging] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  const canUpload = user?.role === "admin" || !!user?.isMonitor;
  useEffect(() => {
    if (user && !canUpload) router.replace("/dashboard");
  }, [user, canUpload, router]);

  if (!user || !canUpload) return <PageLoader />;

  const set = (key: keyof typeof form) => ({
    value: form[key],
    onChange: (
      event: React.ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >
    ) => setForm((prev) => ({ ...prev, [key]: event.target.value })),
  });

  const chooseFile = (next?: File) => {
    if (!next) return;
    if (!EXTENSIONS.some((ext) => next.name.toLowerCase().endsWith(ext))) {
      setError(
        "Ce format n'est pas accepté. Choisissez un fichier PDF, PowerPoint, Word, Excel ou Access."
      );
      return;
    }
    if (next.size > MAX_FILE_SIZE) {
      setError("Ce fichier dépasse 50 Mo.");
      return;
    }
    setError("");
    setFile(next);
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!file) {
      setError("Ajoutez le document du cours.");
      return;
    }
    setSaving(true);
    setError("");
    try {
      const body = new FormData();
      Object.entries({ ...form, price: form.price || "0" }).forEach(
        ([key, value]) => body.append(key, value)
      );
      body.append("document", file);
      const { course } = await api("/api/courses/upload", {
        method: "POST",
        body,
      });
      toast.success("Cours publié.");
      router.push(`/cours/${course._id}`);
    } catch (err) {
      setError(errorMessage(err, "Le cours n'a pas été publié."));
      setSaving(false);
    }
  };

  const select = (
    key: "category" | "level" | "language",
    label: string,
    options: string[]
  ) => (
    <div className="space-y-2">
      <Label htmlFor={key}>{label}</Label>
      <NativeSelect id={key} required className="h-11" {...set(key)}>
        {key !== "language" && (
          <option value="" disabled>
            Choisir
          </option>
        )}
        {options.map((option) => (
          <option key={option}>{option}</option>
        ))}
      </NativeSelect>
    </div>
  );

  return (
    <Page className="max-w-3xl">
      <div className="space-y-4">
        <Button asChild variant="ghost" size="sm" className="-ml-2">
          <Link href="/cours">
            <ArrowLeft className="h-4 w-4" /> Tous les cours
          </Link>
        </Button>
        <PageHeader
          title="Publier un cours"
          description="Le cours est visible dès sa publication. Le document est réservé aux inscrits."
        />
      </div>

      <form
        onSubmit={submit}
        className="space-y-6 rounded-xl border bg-card p-6"
      >
        <Field label="Titre" required maxLength={100} {...set("courseName")} />
        <div className="space-y-2">
          <Label htmlFor="description">Description</Label>
          <Textarea
            id="description"
            rows={5}
            placeholder="Ce que l'on apprend, et pour qui"
            {...set("description")}
          />
        </div>
        <div className="grid gap-5 sm:grid-cols-2">
          {select("category", "Catégorie", CATEGORIES)}
          {select("level", "Niveau", LEVELS)}
          {select("language", "Langue", LANGUAGES)}
          <Field
            label="Prix en euros"
            type="number"
            min={0}
            step="0.01"
            inputMode="decimal"
            placeholder="0"
            hint="Laissez vide pour un cours gratuit."
            {...set("price")}
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="document">Document</Label>
          {file ? (
            <div className="flex items-center gap-3 rounded-lg border p-3">
              <FileUp className="h-5 w-5 shrink-0 text-link" />
              <div className="min-w-0 flex-1 text-sm">
                <p className="truncate font-medium">{file.name}</p>
                <p className="text-muted-foreground">
                  {formatFileSize(file.size)}
                </p>
              </div>
              <Button
                type="button"
                variant="ghost"
                size="icon"
                onClick={() => setFile(null)}
                aria-label="Retirer le document"
              >
                <X className="h-4 w-4" />
              </Button>
            </div>
          ) : (
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              onDragOver={(event) => {
                event.preventDefault();
                setDragging(true);
              }}
              onDragLeave={() => setDragging(false)}
              onDrop={(event) => {
                event.preventDefault();
                setDragging(false);
                chooseFile(event.dataTransfer.files[0]);
              }}
              className={cn(
                "flex w-full flex-col items-center gap-1 rounded-lg border border-dashed px-4 py-8 text-sm transition-colors hover:border-primary/60 hover:bg-primary/5",
                dragging && "border-primary bg-primary/5"
              )}
            >
              <FileUp className="mb-2 h-6 w-6 text-link" />
              <span className="font-medium">
                Choisir un fichier ou le déposer ici
              </span>
              <span className="text-muted-foreground">
                PDF, PowerPoint, Word, Excel ou Access, 50 Mo maximum
              </span>
            </button>
          )}
          <input
            ref={fileRef}
            id="document"
            type="file"
            className="hidden"
            accept={EXTENSIONS.join(",")}
            onChange={(event) => {
              chooseFile(event.target.files?.[0]);
              event.target.value = "";
            }}
          />
        </div>

        {error && <FormMessage type="error">{error}</FormMessage>}
        <Button type="submit" className="h-11 w-full" disabled={saving}>
          {saving && <Loader2 className="h-4 w-4 animate-spin" />}
          {saving ? "Envoi du document…" : "Publier le cours"}
        </Button>
      </form>
    </Page>
  );
}
