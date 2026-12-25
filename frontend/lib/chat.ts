import type { MessageReaction } from "@/components/chat-emoji-picker";

export interface ChatUser {
  _id: string;
  name?: string;
  username?: string;
  email?: string;
  avatar?: string;
}

export interface ChatAttachment {
  url: string;
  name: string;
  type: string;
  size: number;
}

export interface ChatMessage {
  _id: string;
  text: string;
  sender: ChatUser | null;
  attachments?: ChatAttachment[];
  createdAt: string;
  readBy?: string[];
  status?: "sent" | "seen";
  reactions?: MessageReaction[];
}

export interface Conversation {
  _id: string;
  participants: ChatUser[];
  lastMessage?: ChatMessage;
  lastMessageAt?: string;
}

export const otherParticipant = (
  conversation: Conversation | null | undefined,
  currentUserId: string
): ChatUser | null =>
  conversation?.participants.find((p) => p._id !== currentUserId) || null;

export const isUnread = (conversation: Conversation, currentUserId: string) => {
  const last = conversation.lastMessage;
  return (
    !!last?.sender &&
    last.sender._id !== currentUserId &&
    !last.readBy?.includes(currentUserId)
  );
};

export const messagePreview = (message?: ChatMessage) =>
  message?.text ||
  (message?.attachments?.length ? "Pièce jointe" : "Aucun message");

// Heure si c'est aujourd'hui, « Hier », sinon la date
export function formatChatDate(value?: string) {
  if (!value) return "";
  const date = new Date(value);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) {
    return date.toLocaleTimeString("fr-FR", {
      hour: "2-digit",
      minute: "2-digit",
    });
  }
  if (date.toDateString() === yesterday.toDateString()) return "Hier";
  return date.toLocaleDateString("fr-FR", { day: "numeric", month: "short" });
}

// --- Notifications du navigateur (activées depuis les paramètres) ---

const NOTIFICATIONS_KEY = "eduhub:notifications";

export const notificationsSupported = () =>
  typeof window !== "undefined" && "Notification" in window;

export const notificationsEnabled = () =>
  notificationsSupported() &&
  Notification.permission === "granted" &&
  localStorage.getItem(NOTIFICATIONS_KEY) !== "off";

export async function setNotificationsEnabled(enabled: boolean) {
  if (!notificationsSupported()) return false;
  if (enabled && Notification.permission !== "granted") {
    const permission = await Notification.requestPermission();
    if (permission !== "granted") return false;
  }
  localStorage.setItem(NOTIFICATIONS_KEY, enabled ? "on" : "off");
  return enabled;
}

export function notify(title: string, body: string) {
  if (!notificationsEnabled()) return;
  try {
    new Notification(title, { body, icon: "/icon-light-32x32.png" });
  } catch {
    // Chrome Android n'autorise pas ce constructeur : sans gravité
  }
}
