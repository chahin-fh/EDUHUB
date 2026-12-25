"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowLeft,
  Loader2,
  Maximize2,
  MessageCircle,
  PenSquare,
  X,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import CallButtons from "@/components/chat/call-buttons";
import ConversationList from "@/components/chat/conversation-list";
import ConversationView from "@/components/chat/conversation-view";
import NewConversationDialog from "@/components/chat/new-conversation-dialog";
import { useAuth } from "@/contexts/AuthContext";
import { useRealtime } from "@/contexts/RealtimeContext";
import { useConversations } from "@/hooks/use-conversations";
import { isUnread, otherParticipant } from "@/lib/chat";
import { displayName } from "@/lib/utils";

export default function ChatWidget() {
  const { isAuthenticated } = useAuth();
  const { call } = useRealtime();
  const pathname = usePathname() || "";
  // La page /messages a sa propre interface complète
  const enabled = isAuthenticated && !pathname.startsWith("/messages");

  const {
    conversations,
    loading,
    error,
    refresh,
    openWith,
    currentUserId,
  } = useConversations(enabled);
  const [isOpen, setIsOpen] = useState(false);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [isPicking, setIsPicking] = useState(false);

  // Rien ne doit subsister pour la personne suivante qui se connecte
  useEffect(() => {
    setIsOpen(false);
    setSelectedId(null);
  }, [currentUserId]);

  if (!enabled) return null;

  const selected = conversations.find((c) => c._id === selectedId) || null;
  const other = otherParticipant(selected, currentUserId);
  const unread = conversations.filter((c) => isUnread(c, currentUserId)).length;

  // Pendant un appel, la fenêtre d'appel occupe ce coin de l'écran
  if (!isOpen) {
    if (call) return null;
    return (
      <Button
        onClick={() => setIsOpen(true)}
        aria-label={
          unread > 0 ? `Messages, ${unread} non lus` : "Ouvrir les messages"
        }
        className="fixed bottom-5 right-5 z-40 h-14 w-14 rounded-full shadow-lg"
      >
        <MessageCircle className="!size-6" />
        {unread > 0 && (
          <span className="absolute -right-0.5 -top-0.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-red-600 px-1 text-xs font-semibold text-white ring-2 ring-background">
            {unread > 9 ? "9+" : unread}
          </span>
        )}
      </Button>
    );
  }

  return (
    <>
      <section
        aria-label="Messagerie"
        className="fixed inset-x-3 bottom-3 z-50 flex h-[min(34rem,calc(100dvh-5rem))] flex-col overflow-hidden rounded-xl border bg-card shadow-2xl sm:left-auto sm:right-5 sm:bottom-5 sm:w-96"
      >
        <header className="flex h-14 shrink-0 items-center gap-1 border-b px-2">
          {selected && (
            <Button
              variant="ghost"
              size="icon"
              onClick={() => {
                setSelectedId(null);
                refresh();
              }}
              aria-label="Retour aux conversations"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>
          )}
          <h2 className="min-w-0 flex-1 truncate px-2 text-sm font-semibold">
            {selected ? displayName(other, "Compte supprimé") : "Messages"}
          </h2>
          {selected && other && <CallButtons user={other} />}
          {!selected && (
            <>
              <Button
                variant="ghost"
                size="icon"
                onClick={() => setIsPicking(true)}
                aria-label="Nouvelle conversation"
                title="Nouvelle conversation"
              >
                <PenSquare className="h-4 w-4" />
              </Button>
              <Button
                asChild
                variant="ghost"
                size="icon"
                title="Ouvrir la messagerie"
              >
                <Link href="/messages" aria-label="Ouvrir la messagerie">
                  <Maximize2 className="h-4 w-4" />
                </Link>
              </Button>
            </>
          )}
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setIsOpen(false)}
            aria-label="Fermer les messages"
          >
            <X className="h-4 w-4" />
          </Button>
        </header>

        {selected ? (
          <ConversationView
            key={selected._id}
            conversationId={selected._id}
            currentUserId={currentUserId}
            onActivity={refresh}
          />
        ) : (
          <div className="flex-1 overflow-y-auto">
            {loading ? (
              <Loader2 className="mx-auto mt-10 h-6 w-6 animate-spin text-muted-foreground" />
            ) : error && conversations.length === 0 ? (
              <p className="p-6 text-center text-sm text-muted-foreground">
                {error}
              </p>
            ) : conversations.length === 0 ? (
              <div className="flex flex-col items-center gap-4 p-8 text-center">
                <p className="text-sm text-muted-foreground">
                  Vous n&apos;avez pas encore de conversation.
                </p>
                <Button size="sm" onClick={() => setIsPicking(true)}>
                  Écrire à quelqu&apos;un
                </Button>
              </div>
            ) : (
              <ConversationList
                conversations={conversations}
                currentUserId={currentUserId}
                onSelect={(conversation) => setSelectedId(conversation._id)}
              />
            )}
          </div>
        )}
      </section>

      <NewConversationDialog
        open={isPicking}
        onOpenChange={setIsPicking}
        onSelect={async (user) => {
          const conversation = await openWith(user);
          setSelectedId(conversation._id);
        }}
      />
    </>
  );
}
