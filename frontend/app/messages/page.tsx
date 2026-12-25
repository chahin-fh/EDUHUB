"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Loader2, MessageSquare, Search, PenSquare } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import CallButtons from "@/components/chat/call-buttons";
import ConversationList from "@/components/chat/conversation-list";
import ConversationView from "@/components/chat/conversation-view";
import NewConversationDialog from "@/components/chat/new-conversation-dialog";
import { PageLoader } from "@/components/layout/page";
import { useConversations } from "@/hooks/use-conversations";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { errorMessage } from "@/lib/api";
import { otherParticipant } from "@/lib/chat";
import { cn, displayName, initials } from "@/lib/utils";

export default function MessagesPage() {
  const user = useRequireAuth();
  const router = useRouter();
  const userId = user?._id;
  const { conversations, loading, error, refresh, openWith, currentUserId } =
    useConversations();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [isPicking, setIsPicking] = useState(false);

  useEffect(() => {
    if (!userId) return;
    // Lien direct depuis un profil ou une demande : /messages?user=<id>
    const target = new URLSearchParams(window.location.search).get("user");
    if (!target) return;
    window.history.replaceState({}, "", "/messages");
    openWith({ _id: target })
      .then((conversation) => setSelectedId(conversation._id))
      .catch((err) =>
        toast.error(errorMessage(err, "Impossible d'ouvrir la conversation."))
      );
  }, [userId, openWith]);

  if (!user) return <PageLoader />;

  const selected = conversations.find((c) => c._id === selectedId) || null;
  const other = otherParticipant(selected, currentUserId);
  const otherName = displayName(other, "Compte supprimé");
  const search = query.trim().toLowerCase();
  const visible = search
    ? conversations.filter((c) =>
        displayName(otherParticipant(c, currentUserId))
          .toLowerCase()
          .includes(search)
      )
    : conversations;

  return (
    <div className="flex h-[calc(100dvh-3.5rem)] bg-card lg:h-dvh">
      {/* Sur mobile : la liste OU la conversation */}
      <aside
        className={cn(
          "w-full flex-col border-r md:flex md:w-80 md:shrink-0",
          selected ? "hidden" : "flex"
        )}
      >
        <header className="space-y-3 border-b p-4">
          <div className="flex items-center justify-between">
            <h1 className="text-xl font-bold tracking-tight">Messages</h1>
            <Button
              variant="outline"
              size="icon"
              onClick={() => setIsPicking(true)}
              aria-label="Nouvelle conversation"
              title="Nouvelle conversation"
            >
              <PenSquare className="h-4 w-4" />
            </Button>
          </div>
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="Rechercher une conversation"
              aria-label="Rechercher une conversation"
              className="pl-9"
            />
          </div>
        </header>
        <div className="flex-1 overflow-y-auto">
          {loading ? (
            <Loader2 className="mx-auto mt-10 h-6 w-6 animate-spin text-muted-foreground" />
          ) : error && conversations.length === 0 ? (
            <div className="space-y-3 p-6 text-center text-sm">
              <p className="text-muted-foreground">{error}</p>
              <Button variant="outline" size="sm" onClick={refresh}>
                Réessayer
              </Button>
            </div>
          ) : visible.length === 0 ? (
            <p className="p-6 text-center text-sm text-muted-foreground">
              {search
                ? "Aucune conversation ne correspond."
                : "Vous n'avez pas encore de conversation."}
            </p>
          ) : (
            <ConversationList
              conversations={visible}
              currentUserId={currentUserId}
              selectedId={selectedId}
              onSelect={(conversation) => setSelectedId(conversation._id)}
            />
          )}
        </div>
      </aside>

      <section
        className={cn(
          "min-w-0 flex-1 flex-col md:flex",
          selected ? "flex" : "hidden"
        )}
      >
        {selected ? (
          <>
            <header className="flex h-16 shrink-0 items-center gap-3 border-b px-3 md:px-5">
              <Button
                variant="ghost"
                size="icon"
                className="md:hidden"
                onClick={() => {
                  setSelectedId(null);
                  refresh();
                }}
                aria-label="Retour aux conversations"
              >
                <ArrowLeft className="h-5 w-5" />
              </Button>
              <Avatar className="h-9 w-9">
                <AvatarImage src={other?.avatar} />
                <AvatarFallback className="bg-primary/15 text-xs font-semibold text-link">
                  {initials(otherName)}
                </AvatarFallback>
              </Avatar>
              {other ? (
                <button
                  type="button"
                  onClick={() => router.push(`/users/${other._id}`)}
                  className="min-w-0 flex-1 truncate text-left font-semibold hover:underline"
                >
                  {otherName}
                </button>
              ) : (
                <p className="min-w-0 flex-1 truncate font-semibold">
                  {otherName}
                </p>
              )}
              {other && <CallButtons user={other} />}
            </header>
            <ConversationView
              key={selected._id}
              conversationId={selected._id}
              currentUserId={currentUserId}
              onActivity={refresh}
            />
          </>
        ) : (
          <div className="flex flex-1 flex-col items-center justify-center gap-4 bg-background p-8 text-center">
            <MessageSquare className="h-10 w-10 text-muted-foreground/60" />
            <div>
              <h2 className="font-semibold">Choisissez une conversation</h2>
              <p className="mt-1 text-sm text-muted-foreground">
                Ou écrivez à un étudiant ou à un mentor.
              </p>
            </div>
            <Button onClick={() => setIsPicking(true)}>
              Nouvelle conversation
            </Button>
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
    </div>
  );
}
