"use client";

import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import {
  Check,
  CheckCheck,
  FileText,
  Loader2,
  Paperclip,
  Send,
  Smile,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { EmojiPicker, groupReactions } from "@/components/chat-emoji-picker";
import { useRealtime } from "@/contexts/RealtimeContext";
import { api, errorMessage } from "@/lib/api";
import {
  formatChatDate,
  type ChatAttachment,
  type ChatMessage,
} from "@/lib/chat";
import { cn, mediaUrl } from "@/lib/utils";

const REFRESH_MS = 15_000;
const PAGE_SIZE = 50;

function Attachment({
  attachment,
  mine,
}: {
  attachment: ChatAttachment;
  mine: boolean;
}) {
  const url = mediaUrl(attachment.url);
  if (!url) return null;
  if (attachment.type.startsWith("image/")) {
    return (
      <a href={url} target="_blank" rel="noopener noreferrer">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={url}
          alt={attachment.name}
          className="max-h-60 max-w-full rounded-lg object-contain"
        />
      </a>
    );
  }
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className={cn(
        "flex items-center gap-2 rounded-lg p-2 text-sm",
        mine ? "bg-white/15" : "bg-muted"
      )}
    >
      <FileText className="h-5 w-5 shrink-0" />
      <span className="min-w-0 truncate underline-offset-2 hover:underline">
        {attachment.name}
      </span>
    </a>
  );
}

function MessageBubble({
  message,
  currentUserId,
  onReact,
  onDelete,
}: {
  message: ChatMessage;
  currentUserId: string;
  onReact: (emoji: string) => void;
  onDelete: () => void;
}) {
  const [picking, setPicking] = useState(false);
  const mine = message.sender?._id === currentUserId;
  const reactions = groupReactions(message.reactions, currentUserId);

  return (
    <li className={cn("group flex", mine ? "justify-end" : "justify-start")}>
      <div className="max-w-[80%] min-w-0">
        <div
          className={cn(
            "flex items-center gap-1",
            mine ? "flex-row" : "flex-row-reverse"
          )}
        >
          <div
            className={cn(
              "relative flex shrink-0 opacity-0 transition-opacity focus-within:opacity-100 group-hover:opacity-100 [@media(hover:none)]:opacity-60",
              picking && "opacity-100"
            )}
          >
            {mine && message.status !== "seen" && (
              <button
                type="button"
                onClick={onDelete}
                aria-label="Supprimer le message"
                title="Supprimer"
                className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-destructive"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
            <button
              type="button"
              onClick={() => setPicking((value) => !value)}
              aria-label="Réagir au message"
              aria-expanded={picking}
              title="Réagir"
              className="rounded-md p-1.5 text-muted-foreground hover:bg-muted hover:text-foreground"
            >
              <Smile className="h-4 w-4" />
            </button>
            {picking && (
              <EmojiPicker
                align={mine ? "right" : "left"}
                onSelect={(emoji) => {
                  setPicking(false);
                  onReact(emoji);
                }}
                onClose={() => setPicking(false)}
              />
            )}
          </div>
          <div
            className={cn(
              "min-w-0 space-y-2 rounded-2xl px-3.5 py-2 text-sm",
              mine
                ? "rounded-br-md bg-primary text-primary-foreground"
                : "rounded-bl-md border bg-card"
            )}
          >
            {message.attachments?.map((attachment) => (
              <Attachment
                key={attachment.url}
                attachment={attachment}
                mine={mine}
              />
            ))}
            {message.text && (
              <p className="whitespace-pre-wrap [overflow-wrap:anywhere]">
                {message.text}
              </p>
            )}
          </div>
        </div>
        {reactions.length > 0 && (
          <div className={cn("mt-1 flex gap-1", mine && "justify-end")}>
            {reactions.map((reaction) => (
              <button
                key={reaction.emoji}
                type="button"
                onClick={() => onReact(reaction.emoji)}
                aria-pressed={reaction.reactedByMe}
                className={cn(
                  "rounded-full border px-1.5 py-0.5 text-xs",
                  reaction.reactedByMe
                    ? "border-primary/40 bg-primary/10"
                    : "bg-card"
                )}
              >
                {reaction.emoji} {reaction.count > 1 && reaction.count}
              </button>
            ))}
          </div>
        )}
        <p
          className={cn(
            "mt-1 flex items-center gap-1 text-xs text-muted-foreground",
            mine && "justify-end"
          )}
        >
          {formatChatDate(message.createdAt)}
          {mine &&
            (message.status === "seen" ? (
              <CheckCheck className="h-3.5 w-3.5 text-link" aria-label="Vu" />
            ) : (
              <Check className="h-3.5 w-3.5" aria-label="Envoyé" />
            ))}
        </p>
      </div>
    </li>
  );
}

/**
 * Fil de messages et zone de saisie. À monter avec key={conversationId} :
 * changer de conversation repart d'un état neuf, sans mélange de réponses.
 */
export default function ConversationView({
  conversationId,
  currentUserId,
  onActivity,
}: {
  conversationId: string;
  currentUserId: string;
  onActivity: () => void;
}) {
  const { socket } = useRealtime();
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadingOlder, setLoadingOlder] = useState(false);
  const [hasOlder, setHasOlder] = useState(false);
  const [error, setError] = useState("");
  const [text, setText] = useState("");
  const [sending, setSending] = useState(false);

  const scrollRef = useRef<HTMLDivElement>(null);
  const fileRef = useRef<HTMLInputElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const stickToBottom = useRef(true);
  const heightBeforeOlder = useRef<number | null>(null);
  const loadedOnce = useRef(false);
  const alive = useRef(true);
  const activityRef = useRef(onActivity);
  activityRef.current = onActivity;

  const path = `/api/chat/conversations/${conversationId}/messages`;

  const refresh = useCallback(async () => {
    try {
      const data = await api<{ messages: ChatMessage[]; hasMore?: boolean }>(
        `${path}?limit=${PAGE_SIZE}`
      );
      if (!alive.current) return;
      const recent = data.messages;
      // Garde les messages plus anciens déjà chargés
      setMessages((prev) => {
        if (!recent.length) return [];
        const oldest = recent[0].createdAt;
        return [...prev.filter((m) => m.createdAt < oldest), ...recent];
      });
      if (!loadedOnce.current) {
        loadedOnce.current = true;
        setHasOlder(!!data.hasMore);
        activityRef.current(); // messages désormais lus
      }
      setError("");
    } catch (err) {
      if (alive.current && !loadedOnce.current) {
        setError(errorMessage(err, "Impossible de charger les messages."));
      }
    } finally {
      if (alive.current) setLoading(false);
    }
  }, [path]);

  useEffect(() => {
    alive.current = true;
    refresh();
    const timer = window.setInterval(refresh, REFRESH_MS);
    const onUpdate = (data: { conversationId: string }) => {
      if (data?.conversationId === conversationId) refresh();
    };
    socket?.on("chat-updated", onUpdate);
    return () => {
      alive.current = false;
      window.clearInterval(timer);
      socket?.off("chat-updated", onUpdate);
    };
  }, [refresh, socket, conversationId]);

  // Suit la conversation seulement si l'utilisateur est déjà en bas : relire
  // l'historique n'est pas interrompu par l'actualisation.
  useLayoutEffect(() => {
    const box = scrollRef.current;
    if (!box) return;
    if (heightBeforeOlder.current !== null) {
      box.scrollTop = box.scrollHeight - heightBeforeOlder.current;
      heightBeforeOlder.current = null;
    } else if (stickToBottom.current) {
      box.scrollTop = box.scrollHeight;
    }
  }, [messages]);

  const loadOlder = async () => {
    if (!messages.length) return;
    setLoadingOlder(true);
    try {
      const data = await api<{ messages: ChatMessage[]; hasMore?: boolean }>(
        `${path}?limit=${PAGE_SIZE}&before=${encodeURIComponent(
          messages[0].createdAt
        )}`
      );
      if (!alive.current) return;
      heightBeforeOlder.current =
        (scrollRef.current?.scrollHeight || 0) -
        (scrollRef.current?.scrollTop || 0);
      setMessages((prev) => [...data.messages, ...prev]);
      setHasOlder(!!data.hasMore);
    } catch (err) {
      toast.error(errorMessage(err, "Impossible de charger l'historique."));
    } finally {
      if (alive.current) setLoadingOlder(false);
    }
  };

  const send = async (file?: File) => {
    const body = text.trim();
    if ((!body && !file) || sending) return;
    setSending(true);
    try {
      const attachments: ChatAttachment[] = [];
      if (file) {
        const form = new FormData();
        form.append("file", file);
        const { attachment } = await api<{ attachment: ChatAttachment }>(
          "/api/chat/upload",
          { method: "POST", body: form }
        );
        attachments.push(attachment);
      }
      const { message } = await api<{ message: ChatMessage }>(path, {
        method: "POST",
        body: { text: body, attachments },
      });
      activityRef.current();
      if (!alive.current) return;
      stickToBottom.current = true;
      setMessages((prev) =>
        prev.some((m) => m._id === message._id) ? prev : [...prev, message]
      );
      // Le texte n'est effacé qu'une fois le message réellement envoyé
      setText("");
    } catch (err) {
      toast.error(errorMessage(err, "Le message n'a pas été envoyé."));
    } finally {
      if (alive.current) {
        setSending(false);
        inputRef.current?.focus();
      }
    }
  };

  const react = async (id: string, emoji: string) => {
    try {
      const { message } = await api<{ message: ChatMessage }>(
        `${path}/${id}/reactions`,
        { method: "POST", body: { emoji } }
      );
      setMessages((prev) => prev.map((m) => (m._id === id ? message : m)));
    } catch (err) {
      toast.error(errorMessage(err, "La réaction n'a pas été enregistrée."));
    }
  };

  const remove = async (id: string) => {
    try {
      await api(`${path}/${id}`, { method: "DELETE" });
      setMessages((prev) => prev.filter((m) => m._id !== id));
      activityRef.current();
    } catch (err) {
      toast.error(errorMessage(err, "Le message n'a pas été supprimé."));
      refresh();
    }
  };

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <div
        ref={scrollRef}
        onScroll={(event) => {
          const box = event.currentTarget;
          stickToBottom.current =
            box.scrollHeight - box.scrollTop - box.clientHeight < 80;
        }}
        className="flex-1 overflow-y-auto bg-background p-4"
      >
        {loading ? (
          <div className="flex h-full items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-muted-foreground" />
          </div>
        ) : error ? (
          <div className="flex h-full flex-col items-center justify-center gap-3 text-center text-sm">
            <p>{error}</p>
            <Button variant="outline" size="sm" onClick={refresh}>
              Réessayer
            </Button>
          </div>
        ) : messages.length === 0 ? (
          <p className="flex h-full items-center justify-center text-center text-sm text-muted-foreground">
            Écrivez le premier message de cette conversation.
          </p>
        ) : (
          <>
            {hasOlder && (
              <div className="mb-4 text-center">
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={loadOlder}
                  disabled={loadingOlder}
                >
                  {loadingOlder && <Loader2 className="h-4 w-4 animate-spin" />}
                  Messages précédents
                </Button>
              </div>
            )}
            <ul className="space-y-3" aria-live="polite">
              {messages.map((message) => (
                <MessageBubble
                  key={message._id}
                  message={message}
                  currentUserId={currentUserId}
                  onReact={(emoji) => react(message._id, emoji)}
                  onDelete={() => remove(message._id)}
                />
              ))}
            </ul>
          </>
        )}
      </div>

      <form
        onSubmit={(event) => {
          event.preventDefault();
          send();
        }}
        className="flex items-end gap-2 border-t bg-card p-3"
      >
        <input
          ref={fileRef}
          type="file"
          className="hidden"
          accept="image/*,.pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,.txt,.zip,.json"
          onChange={(event) => {
            const file = event.target.files?.[0];
            event.target.value = "";
            if (file) send(file);
          }}
        />
        <Button
          type="button"
          variant="ghost"
          size="icon-lg"
          disabled={sending}
          onClick={() => fileRef.current?.click()}
          aria-label="Joindre un fichier"
          title="Joindre un fichier (20 Mo max)"
        >
          <Paperclip className="h-5 w-5" />
        </Button>
        <textarea
          ref={inputRef}
          value={text}
          onChange={(event) => setText(event.target.value)}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              !event.shiftKey &&
              !event.nativeEvent.isComposing
            ) {
              event.preventDefault();
              send();
            }
          }}
          rows={1}
          maxLength={5000}
          placeholder="Votre message"
          aria-label="Votre message"
          className="max-h-32 min-h-10 flex-1 resize-none rounded-lg border border-input bg-background px-3 py-2 text-base outline-none [field-sizing:content] placeholder:text-muted-foreground focus-visible:border-ring md:text-sm"
        />
        <Button
          type="submit"
          size="icon-lg"
          disabled={sending || !text.trim()}
          aria-label="Envoyer"
        >
          {sending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Send className="h-4 w-4" />
          )}
        </Button>
      </form>
    </div>
  );
}
