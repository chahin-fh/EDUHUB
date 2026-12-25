"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAuth } from "@/contexts/AuthContext";
import { useRealtime } from "@/contexts/RealtimeContext";
import { api, errorMessage } from "@/lib/api";
import {
  messagePreview,
  notify,
  otherParticipant,
  type ChatUser,
  type Conversation,
} from "@/lib/chat";
import { displayName } from "@/lib/utils";

const REFRESH_MS = 30_000;

// Liste des conversations : temps réel par socket, avec actualisation
// périodique de secours si la socket est coupée.
export function useConversations(enabled = true) {
  const { user, isAuthenticated } = useAuth();
  const { socket } = useRealtime();
  const currentUserId = user?.id || "";
  const active = enabled && isAuthenticated;

  const [conversations, setConversations] = useState<Conversation[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const lastSeen = useRef<Map<string, string> | null>(null);

  const refresh = useCallback(async () => {
    try {
      const data = await api<{ conversations: Conversation[] }>(
        "/api/chat/conversations"
      );
      const next = data.conversations || [];

      // Premier chargement : on mémorise sans notifier l'historique
      const previous = lastSeen.current;
      if (previous && document.hidden) {
        next.forEach((conversation) => {
          const last = conversation.lastMessage;
          if (
            last?.sender &&
            last.sender._id !== currentUserId &&
            previous.get(conversation._id) !== last._id &&
            !last.readBy?.includes(currentUserId)
          ) {
            notify(
              displayName(otherParticipant(conversation, currentUserId)),
              messagePreview(last)
            );
          }
        });
      }
      lastSeen.current = new Map(
        next.map((c) => [c._id, c.lastMessage?._id || ""])
      );

      setConversations(next);
      setError("");
    } catch (err) {
      setError(errorMessage(err, "Impossible de charger les conversations."));
    } finally {
      setLoading(false);
    }
  }, [currentUserId]);

  useEffect(() => {
    if (!active) return;
    refresh();
    const timer = window.setInterval(refresh, REFRESH_MS);
    socket?.on("chat-updated", refresh);
    socket?.on("connect", refresh);
    return () => {
      window.clearInterval(timer);
      socket?.off("chat-updated", refresh);
      socket?.off("connect", refresh);
    };
  }, [active, refresh, socket]);

  // Ouvre (ou crée) la conversation avec un utilisateur
  const openWith = useCallback(async (other: Pick<ChatUser, "_id">) => {
    const { conversation } = await api<{ conversation: Conversation }>(
      "/api/chat/conversations",
      { method: "POST", body: { userId: other._id } }
    );
    setConversations((prev) =>
      prev.some((c) => c._id === conversation._id)
        ? prev
        : [conversation, ...prev]
    );
    return conversation;
  }, []);

  return { conversations, loading, error, refresh, openWith, currentUserId };
}
