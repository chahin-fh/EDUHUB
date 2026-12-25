"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { Inbox, Loader2, MessageSquare, Send } from "lucide-react";
import { toast } from "sonner";
import {
  EmptyState,
  ErrorState,
  Page,
  PageHeader,
  PageLoader,
} from "@/components/layout/page";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { useRealtime } from "@/contexts/RealtimeContext";
import { useRequireAuth } from "@/hooks/use-require-auth";
import { api, errorMessage } from "@/lib/api";
import type { MatchRequest } from "@/lib/matching";
import { cn, displayName, initials, timeAgo } from "@/lib/utils";

const STATUS = {
  pending: {
    label: "En attente",
    className: "bg-amber-500/15 text-amber-700 dark:text-amber-300",
  },
  accepted: {
    label: "Acceptée",
    className: "bg-green-500/15 text-green-700 dark:text-green-300",
  },
  declined: {
    label: "Refusée",
    className: "bg-red-500/15 text-red-700 dark:text-red-300",
  },
};

export default function DemandesPage() {
  const user = useRequireAuth();
  const { socket } = useRealtime();
  const [sent, setSent] = useState<MatchRequest[]>([]);
  const [received, setReceived] = useState<MatchRequest[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [processingId, setProcessingId] = useState<string | null>(null);

  const refresh = useCallback(async () => {
    try {
      const data = await api("/api/matching/requests");
      setSent(data.sent);
      setReceived(data.received);
      setError("");
    } catch (err) {
      setError(errorMessage(err, "Impossible de charger les demandes."));
    } finally {
      setLoading(false);
    }
  }, []);

  const userId = user?.id;
  useEffect(() => {
    if (userId) refresh();
  }, [userId, refresh]);

  useEffect(() => {
    if (!socket) return;
    socket.on("match-request-updated", refresh);
    socket.on("match-request-created", refresh);
    return () => {
      socket.off("match-request-updated", refresh);
      socket.off("match-request-created", refresh);
    };
  }, [socket, refresh]);

  const respond = async (id: string, status: "accepted" | "declined") => {
    setProcessingId(id);
    try {
      await api(`/api/matching/request/${id}`, {
        method: "PATCH",
        body: { status },
      });
      toast.success(
        status === "accepted"
          ? "Demande acceptée : vous pouvez discuter."
          : "Demande refusée."
      );
    } catch (err) {
      toast.error(errorMessage(err, "La réponse n'a pas été enregistrée."));
    }
    await refresh();
    setProcessingId(null);
  };

  if (!user || loading) return <PageLoader />;

  const pendingCount = received.filter((r) => r.status === "pending").length;

  const renderRequest = (request: MatchRequest, isSent: boolean) => {
    const person = isSent ? request.mentor : request.requester;
    const name = displayName(person);
    const status = STATUS[request.status];
    return (
      <li key={request._id} className="rounded-xl border bg-card p-5">
        <div className="flex flex-wrap items-start gap-x-4 gap-y-3">
          <Avatar className="h-11 w-11">
            <AvatarImage src={person.avatar} />
            <AvatarFallback className="bg-primary/15 text-sm font-semibold text-link">
              {initials(name)}
            </AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <Link
              href={`/users/${person._id}`}
              className="font-semibold hover:underline"
            >
              {name}
            </Link>
            <p className="text-sm text-muted-foreground">
              {request.subject.name} · {timeAgo(request.createdAt)}
            </p>
          </div>
          <span
            className={cn(
              "rounded-md px-2 py-1 text-xs font-medium",
              status.className
            )}
          >
            {status.label}
          </span>
        </div>
        {request.message && (
          <p className="mt-4 text-sm [overflow-wrap:anywhere]">
            {request.message}
          </p>
        )}
        {request.status === "accepted" && (
          <Button asChild size="sm" variant="outline" className="mt-4">
            <Link href={`/messages?user=${person._id}`}>
              <MessageSquare className="h-4 w-4" /> Discuter
            </Link>
          </Button>
        )}
        {!isSent && request.status === "pending" && (
          <div className="mt-4 flex gap-2">
            <Button
              size="sm"
              disabled={processingId !== null}
              onClick={() => respond(request._id, "accepted")}
            >
              {processingId === request._id && (
                <Loader2 className="h-4 w-4 animate-spin" />
              )}
              Accepter
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={processingId !== null}
              onClick={() => respond(request._id, "declined")}
            >
              Refuser
            </Button>
          </div>
        )}
      </li>
    );
  };

  return (
    <Page className="max-w-4xl">
      <PageHeader
        title="Demandes de session"
        description="Répondez aux étudiants qui vous sollicitent et suivez vos propres demandes."
      />
      {error ? (
        <ErrorState message={error} onRetry={refresh} />
      ) : (
        <Tabs defaultValue="received" className="gap-5">
          <TabsList>
            <TabsTrigger value="received">
              Reçues
              {pendingCount > 0 && (
                <span className="rounded-full bg-primary px-1.5 text-xs text-primary-foreground">
                  {pendingCount}
                </span>
              )}
            </TabsTrigger>
            <TabsTrigger value="sent">Envoyées</TabsTrigger>
          </TabsList>
          <TabsContent value="received">
            {received.length === 0 ? (
              <EmptyState
                icon={Inbox}
                title="Aucune demande reçue"
                description="Ajoutez les matières que vous enseignez à votre profil pour être sollicité."
              >
                <Button asChild variant="outline">
                  <Link href="/profile">Compléter mon profil</Link>
                </Button>
              </EmptyState>
            ) : (
              <ul className="space-y-3">
                {received.map((r) => renderRequest(r, false))}
              </ul>
            )}
          </TabsContent>
          <TabsContent value="sent">
            {sent.length === 0 ? (
              <EmptyState
                icon={Send}
                title="Aucune demande envoyée"
                description="Trouvez un étudiant qui enseigne la matière dont vous avez besoin."
              >
                <Button asChild>
                  <Link href="/apprendre">Choisir une matière</Link>
                </Button>
              </EmptyState>
            ) : (
              <ul className="space-y-3">
                {sent.map((r) => renderRequest(r, true))}
              </ul>
            )}
          </TabsContent>
        </Tabs>
      )}
    </Page>
  );
}
