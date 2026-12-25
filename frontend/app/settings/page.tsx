"use client";

import { useEffect, useState, type FormEvent, type ReactNode } from "react";
import Link from "next/link";
import { useTheme } from "next-themes";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Page, PageHeader, PageLoader } from "@/components/layout/page";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { NativeSelect } from "@/components/ui/native-select";
import { Switch } from "@/components/ui/switch";
import { useAuth } from "@/contexts/AuthContext";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { api, errorMessage } from "@/lib/api";
import {
  notificationsEnabled,
  notificationsSupported,
  setNotificationsEnabled,
} from "@/lib/chat";

const EMPTY_PASSWORDS = { currentPassword: "", newPassword: "", confirm: "" };

function Section({
  title,
  description,
  children,
}: {
  title: string;
  description: string;
  children: ReactNode;
}) {
  return (
    <section className="grid gap-5 py-8 first:pt-0 md:grid-cols-[16rem_1fr] md:gap-10">
      <div>
        <h2 className="font-semibold">{title}</h2>
        <p className="mt-1 text-sm text-muted-foreground">{description}</p>
      </div>
      <div className="min-w-0">{children}</div>
    </section>
  );
}

export default function SettingsPage() {
  const user = useRequireAuth();
  const { updateUser } = useAuth();
  const { theme, setTheme } = useTheme();
  const [passwords, setPasswords] = useState(EMPTY_PASSWORDS);
  const [passwordError, setPasswordError] = useState("");
  const [savingPassword, setSavingPassword] = useState(false);
  const [notifications, setNotifications] = useState(false);
  const [supported, setSupported] = useState(true);
  const [togglingMentor, setTogglingMentor] = useState(false);

  useEffect(() => {
    setSupported(notificationsSupported());
    setNotifications(notificationsEnabled());
  }, []);

  if (!user) return <PageLoader />;

  const changePassword = async (event: FormEvent) => {
    event.preventDefault();
    if (passwords.newPassword !== passwords.confirm) {
      setPasswordError("Les deux nouveaux mots de passe sont différents.");
      return;
    }
    setPasswordError("");
    setSavingPassword(true);
    try {
      await api("/api/auth/change-password", {
        method: "PUT",
        body: {
          currentPassword: passwords.currentPassword,
          newPassword: passwords.newPassword,
        },
      });
      setPasswords(EMPTY_PASSWORDS);
      toast.success("Mot de passe modifié.");
    } catch (err) {
      setPasswordError(
        errorMessage(err, "Le mot de passe n'a pas été modifié.")
      );
    } finally {
      setSavingPassword(false);
    }
  };

  const toggleNotifications = async (enabled: boolean) => {
    const active = await setNotificationsEnabled(enabled);
    setNotifications(active);
    if (enabled && !active) {
      toast.error(
        "Votre navigateur bloque les notifications de ce site. Autorisez-les dans ses réglages."
      );
    }
  };

  const toggleMentor = async () => {
    setTogglingMentor(true);
    try {
      const data = await api("/api/monitor/toggle", { method: "POST" });
      updateUser({ isMonitor: data.isMonitor });
      toast.success(
        data.isMonitor
          ? "Vous apparaissez maintenant parmi les mentors."
          : "Vous n'apparaissez plus parmi les mentors."
      );
    } catch (err) {
      toast.error(errorMessage(err, "Le réglage n'a pas été enregistré."));
    } finally {
      setTogglingMentor(false);
    }
  };

  const passwordField = (
    key: keyof typeof EMPTY_PASSWORDS,
    label: string,
    autoComplete: string
  ) => (
    <div className="space-y-2">
      <Label htmlFor={key}>{label}</Label>
      <Input
        id={key}
        type="password"
        required
        minLength={key === "currentPassword" ? undefined : 8}
        autoComplete={autoComplete}
        value={passwords[key]}
        onChange={(event) =>
          setPasswords((prev) => ({ ...prev, [key]: event.target.value }))
        }
      />
    </div>
  );

  return (
    <Page className="max-w-4xl">
      <PageHeader title="Paramètres" />
      <div className="divide-y">
        <Section
          title="Profil"
          description="Nom, photo, présentation et matières."
        >
          <Button asChild variant="outline">
            <Link href="/profile">Modifier mon profil</Link>
          </Button>
        </Section>

        {user.role !== "admin" && (
          <Section
            title="Enseigner"
            description="Les mentors apparaissent dans l'annuaire, reçoivent des demandes et publient des cours."
          >
            <div className="flex items-center gap-3">
              <Switch
                id="mentor"
                checked={!!user.isMonitor}
                disabled={togglingMentor}
                onCheckedChange={toggleMentor}
              />
              <Label htmlFor="mentor">Être visible comme mentor</Label>
            </div>
          </Section>
        )}

        <Section
          title="Mot de passe"
          description="8 caractères minimum."
        >
          <form onSubmit={changePassword} className="max-w-sm space-y-5">
            {passwordField(
              "currentPassword",
              "Mot de passe actuel",
              "current-password"
            )}
            {passwordField(
              "newPassword",
              "Nouveau mot de passe",
              "new-password"
            )}
            {passwordField(
              "confirm",
              "Confirmer le nouveau mot de passe",
              "new-password"
            )}
            {passwordError && (
              <p role="alert" className="text-sm text-destructive">
                {passwordError}
              </p>
            )}
            <Button type="submit" disabled={savingPassword}>
              {savingPassword && <Loader2 className="h-4 w-4 animate-spin" />}
              Changer le mot de passe
            </Button>
          </form>
        </Section>

        <Section
          title="Notifications"
          description="Quand EduHub est ouvert dans un onglet en arrière-plan."
        >
          <div className="flex items-center gap-3">
            <Switch
              id="notifications"
              checked={notifications}
              disabled={!supported}
              onCheckedChange={toggleNotifications}
            />
            <Label htmlFor="notifications">Nouveaux messages et appels</Label>
          </div>
          {!supported && (
            <p className="mt-3 text-sm text-muted-foreground">
              Ce navigateur ne prend pas en charge les notifications.
            </p>
          )}
        </Section>

        <Section title="Apparence" description="Thème de l'interface.">
          <NativeSelect
            aria-label="Thème"
            className="max-w-xs"
            value={theme}
            onChange={(event) => setTheme(event.target.value)}
          >
            <option value="system">Comme mon appareil</option>
            <option value="light">Clair</option>
            <option value="dark">Sombre</option>
          </NativeSelect>
        </Section>
      </div>
    </Page>
  );
}
