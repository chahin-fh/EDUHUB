import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

import { API_BASE } from './api-config'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

// Un item d'expertise peut être soit une simple chaîne ("Maths"),
// soit un objet { subject, level, verified } où subject est lui-même
// une chaîne ou un objet { _id, name, slug } (selon le peuplement côté API).
export type ExpertiseItem =
  | string
  | {
      subject: string | { _id: string; name: string; slug?: string };
      level?: string;
      verified?: boolean;
    };

// Retourne le libellé affichable d'un item d'expertise (toujours une chaîne).
export function getExpertiseLabel(exp: ExpertiseItem | undefined | null): string {
  if (!exp) return "";
  if (typeof exp === "string") return exp;
  if (typeof exp.subject === "string") return exp.subject;
  return exp.subject?.name || exp.subject?._id || "";
}

// Formate une date en "Il y a X min/h/j" (temps relatif en français).
export function timeAgo(dateStr?: string | Date): string {
  if (!dateStr) return "";
  const diff = Date.now() - new Date(dateStr).getTime();
  const minutes = Math.floor(diff / 60000);
  if (minutes < 1) return "À l'instant";
  if (minutes < 60) return `Il y a ${minutes} min`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `Il y a ${hours} h`;
  const days = Math.floor(hours / 24);
  return `Il y a ${days} j`;
}

// Adresse d'un fichier servi par l'API (avatar, pièce jointe). Les anciennes
// adresses absolues (« http://localhost:5000/uploads/… ») sont ramenées sur
// l'API actuelle ; les autres URL http(s) sont laissées telles quelles.
export function mediaUrl(url?: string | null): string | undefined {
  if (!url) return undefined;
  const index = url.indexOf("/uploads/");
  if (index >= 0) return `${API_BASE}${url.slice(index)}`;
  return /^(https?:|blob:|data:image\/)/i.test(url) ? url : undefined;
}

// Nom affichable d'un utilisateur, même incomplet
export function displayName(
  user?: { name?: string; username?: string } | null,
  fallback = "Utilisateur"
): string {
  return user?.name || user?.username || fallback;
}

// Initiales pour les avatars (« Sami Ben Ali » → « SB »)
export function initials(name?: string): string {
  const parts = (name || "").trim().split(/\s+/).filter(Boolean);
  return (
    parts
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join("") || "?"
  );
}
