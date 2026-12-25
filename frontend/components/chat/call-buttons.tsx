"use client";

import { Monitor, Phone, Video } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useRealtime, type CallKind } from "@/contexts/RealtimeContext";
import type { ChatUser } from "@/lib/chat";
import { displayName } from "@/lib/utils";

const actions: { kind: CallKind; label: string; icon: typeof Phone }[] = [
  { kind: "audio", label: "Appel audio", icon: Phone },
  { kind: "video", label: "Appel vidéo", icon: Video },
  { kind: "screen", label: "Partager mon écran", icon: Monitor },
];

export default function CallButtons({ user }: { user: ChatUser }) {
  const { call, startCall } = useRealtime();
  return (
    <div className="flex items-center">
      {actions.map(({ kind, label, icon: Icon }) => (
        <Button
          key={kind}
          variant="ghost"
          size="icon"
          disabled={!!call}
          onClick={() =>
            startCall(
              { id: user._id, name: displayName(user), avatar: user.avatar },
              kind
            )
          }
          aria-label={label}
          title={label}
        >
          <Icon className="h-4 w-4" />
        </Button>
      ))}
    </div>
  );
}
