"use client";

import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import {
  formatChatDate,
  isUnread,
  messagePreview,
  otherParticipant,
  type Conversation,
} from "@/lib/chat";
import { cn, displayName, initials } from "@/lib/utils";

export default function ConversationList({
  conversations,
  currentUserId,
  selectedId,
  onSelect,
}: {
  conversations: Conversation[];
  currentUserId: string;
  selectedId?: string | null;
  onSelect: (conversation: Conversation) => void;
}) {
  return (
    <ul className="space-y-0.5 p-2">
      {conversations.map((conversation) => {
        const other = otherParticipant(conversation, currentUserId);
        const name = displayName(other, "Compte supprimé");
        const unread = isUnread(conversation, currentUserId);
        const isMine = conversation.lastMessage?.sender?._id === currentUserId;
        return (
          <li key={conversation._id}>
            <button
              type="button"
              onClick={() => onSelect(conversation)}
              aria-current={selectedId === conversation._id || undefined}
              className={cn(
                "flex w-full items-center gap-3 rounded-lg p-2.5 text-left transition-colors",
                selectedId === conversation._id
                  ? "bg-primary/10"
                  : "hover:bg-muted"
              )}
            >
              <Avatar className="h-10 w-10">
                <AvatarImage src={other?.avatar} />
                <AvatarFallback className="bg-primary/15 text-xs font-semibold text-link">
                  {initials(name)}
                </AvatarFallback>
              </Avatar>
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span
                    className={cn(
                      "truncate text-sm",
                      unread ? "font-semibold" : "font-medium"
                    )}
                  >
                    {name}
                  </span>
                  <span className="shrink-0 text-xs text-muted-foreground">
                    {formatChatDate(
                      conversation.lastMessage?.createdAt ||
                        conversation.lastMessageAt
                    )}
                  </span>
                </span>
                <span className="flex items-center gap-2">
                  <span
                    className={cn(
                      "flex-1 truncate text-sm",
                      unread ? "text-foreground" : "text-muted-foreground"
                    )}
                  >
                    {isMine && "Vous : "}
                    {messagePreview(conversation.lastMessage)}
                  </span>
                  {unread && (
                    <span className="h-2 w-2 shrink-0 rounded-full bg-primary">
                      <span className="sr-only">Non lu</span>
                    </span>
                  )}
                </span>
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
