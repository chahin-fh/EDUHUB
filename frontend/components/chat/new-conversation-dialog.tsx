"use client";

import { useEffect, useState } from "react";
import { Loader2, Search } from "lucide-react";
import { toast } from "sonner";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { api, errorMessage } from "@/lib/api";
import type { ChatUser } from "@/lib/chat";
import { displayName, initials } from "@/lib/utils";

export default function NewConversationDialog({
  open,
  onOpenChange,
  onSelect,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  onSelect: (user: ChatUser) => Promise<void>;
}) {
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<ChatUser[]>([]);
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [openingId, setOpeningId] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;
    const controller = new AbortController();
    const timer = window.setTimeout(
      async () => {
        setLoading(true);
        try {
          const data = await api<{
            users: ChatUser[];
            pagination: { hasMore: boolean };
          }>(
            `/api/chat/users?page=${page}&limit=20&q=${encodeURIComponent(
              query.trim()
            )}`,
            { signal: controller.signal }
          );
          setUsers((prev) =>
            page === 1 ? data.users : [...prev, ...data.users]
          );
          setHasMore(data.pagination.hasMore);
          setError("");
          setLoading(false);
        } catch (err) {
          if (controller.signal.aborted) return;
          setError(errorMessage(err, "La recherche a échoué."));
          setLoading(false);
        }
      },
      page === 1 && query ? 300 : 0
    );
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [open, query, page]);

  const select = async (user: ChatUser) => {
    setOpeningId(user._id);
    try {
      await onSelect(user);
      onOpenChange(false);
      setQuery("");
      setPage(1);
    } catch (err) {
      toast.error(errorMessage(err, "Impossible d'ouvrir la conversation."));
    } finally {
      setOpeningId(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="flex max-h-[80dvh] flex-col sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Nouvelle conversation</DialogTitle>
          <DialogDescription>
            Recherchez une personne par nom ou par email.
          </DialogDescription>
        </DialogHeader>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setPage(1);
            }}
            placeholder="Rechercher une personne"
            aria-label="Rechercher une personne"
            className="pl-9"
          />
        </div>
        <div className="-mx-2 min-h-[12rem] flex-1 overflow-y-auto">
          {error ? (
            <p className="p-6 text-center text-sm text-destructive">{error}</p>
          ) : (
            <ul>
              {users.map((user) => {
                const name = displayName(user);
                return (
                  <li key={user._id}>
                    <button
                      type="button"
                      disabled={!!openingId}
                      onClick={() => select(user)}
                      className="flex w-full items-center gap-3 rounded-lg p-2 text-left transition-colors hover:bg-muted disabled:opacity-60"
                    >
                      <Avatar className="h-9 w-9">
                        <AvatarImage src={user.avatar} />
                        <AvatarFallback className="bg-primary/15 text-xs font-semibold text-link">
                          {initials(name)}
                        </AvatarFallback>
                      </Avatar>
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-sm font-medium">
                          {name}
                        </span>
                        <span className="block truncate text-xs text-muted-foreground">
                          {user.email}
                        </span>
                      </span>
                      {openingId === user._id && (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      )}
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
          {loading && (
            <Loader2 className="mx-auto my-6 h-5 w-5 animate-spin text-muted-foreground" />
          )}
          {!loading && !error && users.length === 0 && (
            <p className="p-6 text-center text-sm text-muted-foreground">
              Aucun utilisateur trouvé.
            </p>
          )}
          {!loading && !error && hasMore && (
            <div className="p-2 text-center">
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setPage((value) => value + 1)}
              >
                Afficher plus
              </Button>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
