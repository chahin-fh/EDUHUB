"use client";

import { useEffect, useRef } from "react";
import { cn } from "@/lib/utils";

// =====================================================================
// Sélecteur d'emoji + helpers pour les réactions sur les messages.
// Utilisé par le chat-widget et la page /messages.
// =====================================================================

// Liste d'emojis rapides pour réagir aux messages
export const CHAT_EMOJIS = ["👍", "❤️", "😂", "😮", "😢", "🙏", "🔥", "🎉"];

export interface MessageReaction {
  emoji: string;
  user: string; // id de l'utilisateur qui a réagi
  createdAt?: string;
}

export interface GroupedReaction {
  emoji: string;
  count: number;
  reactedByMe: boolean;
}

// Regroupe les réactions par emoji et indique si l'utilisateur courant a réagi
export function groupReactions(
  reactions: MessageReaction[] | undefined,
  currentUserId: string
): GroupedReaction[] {
  const map = new Map<string, GroupedReaction>();
  (reactions || []).forEach((r) => {
    const current = map.get(r.emoji) || {
      emoji: r.emoji,
      count: 0,
      reactedByMe: false,
    };
    current.count += 1;
    if (r.user?.toString() === currentUserId) current.reactedByMe = true;
    map.set(r.emoji, current);
  });
  return Array.from(map.values());
}

// Petit panneau d'emojis ; se ferme avec Échap ou un clic à l'extérieur
export function EmojiPicker({
  onSelect,
  onClose,
  align = "left",
}: {
  onSelect: (emoji: string) => void;
  onClose?: () => void;
  align?: "left" | "right";
}) {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!onClose) return;
    const onPointerDown = (event: PointerEvent) => {
      // Le bouton d'ouverture (même parent) gère lui-même la fermeture
      if (!ref.current?.parentElement?.contains(event.target as Node)) onClose();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [onClose]);

  return (
    <div
      ref={ref}
      className={cn(
        "absolute bottom-full z-50 mb-1 grid w-max grid-cols-4 gap-0.5 rounded-xl border bg-popover p-1.5 shadow-lg",
        align === "right" ? "right-0" : "left-0"
      )}
    >
      {CHAT_EMOJIS.map((emoji) => (
        <button
          key={emoji}
          type="button"
          onClick={() => onSelect(emoji)}
          className="flex h-9 w-9 items-center justify-center rounded-lg text-lg hover:bg-muted"
          aria-label={`Réagir avec ${emoji}`}
        >
          {emoji}
        </button>
      ))}
    </div>
  );
}
