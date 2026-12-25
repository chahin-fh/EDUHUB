"use client";

import { useEffect, useRef, useState } from "react";
import {
  Maximize2,
  Mic,
  MicOff,
  Minimize2,
  Monitor,
  MonitorOff,
  Phone,
  PhoneOff,
  Video,
  VideoOff,
} from "lucide-react";
import type { Call } from "@/contexts/RealtimeContext";
import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn, initials } from "@/lib/utils";

interface CallOverlayProps {
  call: Call;
  localStream: MediaStream | null;
  remoteStream: MediaStream | null;
  remoteVideo: boolean;
  localVideo: "off" | "camera" | "screen";
  isMuted: boolean;
  onAccept: () => void;
  onHangUp: () => void;
  onToggleMute: () => void;
  onSwitchVideo: (target: "camera" | "screen") => void;
}

function MediaVideo({
  stream,
  className,
}: {
  stream: MediaStream | null;
  className?: string;
}) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream;
  }, [stream]);
  // Muet : le son distant passe par l'élément <audio>
  return (
    <video ref={ref} autoPlay playsInline muted className={className} />
  );
}

function RemoteAudio({ stream }: { stream: MediaStream | null }) {
  const ref = useRef<HTMLAudioElement>(null);
  useEffect(() => {
    if (ref.current) ref.current.srcObject = stream;
  }, [stream]);
  return <audio ref={ref} autoPlay />;
}

function CallButton({
  label,
  active,
  danger,
  onClick,
  children,
}: {
  label: string;
  active?: boolean;
  danger?: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={label}
      title={label}
      className={cn(
        "flex h-11 w-11 items-center justify-center rounded-full text-white transition-colors",
        danger
          ? "bg-red-600 hover:bg-red-700"
          : active
          ? "bg-primary hover:bg-primary/90"
          : "bg-white/15 hover:bg-white/25"
      )}
    >
      {children}
    </button>
  );
}

const incomingLabel = {
  audio: "Appel audio entrant",
  video: "Appel vidéo entrant",
  screen: "Souhaite partager son écran",
};

export default function CallOverlay({
  call,
  localStream,
  remoteStream,
  remoteVideo,
  localVideo,
  isMuted,
  onAccept,
  onHangUp,
  onToggleMute,
  onSwitchVideo,
}: CallOverlayProps) {
  const [minimized, setMinimized] = useState(false);
  const { phase, peer, kind } = call;
  const status =
    phase === "incoming"
      ? incomingLabel[kind]
      : phase === "calling"
      ? "Appel en cours…"
      : "En communication";

  return (
    <section
      role="dialog"
      aria-label={`Appel avec ${peer.name}`}
      className="fixed bottom-4 right-4 z-[80] w-[min(24rem,calc(100vw-2rem))] overflow-hidden rounded-xl bg-[#12151d] text-white shadow-2xl"
    >
      <RemoteAudio stream={remoteStream} />

      <header className="flex items-center gap-3 p-3">
        <Avatar className="h-9 w-9">
          <AvatarImage src={peer.avatar} />
          <AvatarFallback className="bg-primary text-xs font-semibold text-white">
            {initials(peer.name)}
          </AvatarFallback>
        </Avatar>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{peer.name}</p>
          <p className="text-xs text-white/70" aria-live="polite">
            {status}
          </p>
        </div>
        {phase === "active" && (
          <button
            type="button"
            onClick={() => setMinimized((value) => !value)}
            aria-label={minimized ? "Agrandir l'appel" : "Réduire l'appel"}
            className="rounded-md p-2 text-white/70 transition-colors hover:bg-white/10 hover:text-white"
          >
            {minimized ? (
              <Maximize2 className="h-4 w-4" />
            ) : (
              <Minimize2 className="h-4 w-4" />
            )}
          </button>
        )}
      </header>

      {phase !== "incoming" && !minimized && (
        <div className="relative aspect-video bg-black">
          {remoteVideo && remoteStream ? (
            <MediaVideo
              stream={remoteStream}
              className="h-full w-full object-contain"
            />
          ) : (
            <div className="flex h-full items-center justify-center">
              <Avatar className="h-20 w-20">
                <AvatarImage src={peer.avatar} />
                <AvatarFallback className="bg-white/10 text-2xl font-semibold text-white">
                  {initials(peer.name)}
                </AvatarFallback>
              </Avatar>
            </div>
          )}
          {localVideo !== "off" && (
            <MediaVideo
              stream={localStream}
              className="absolute bottom-2 right-2 aspect-video w-28 rounded-md border border-white/25 bg-black object-cover"
            />
          )}
        </div>
      )}

      <footer className="flex items-center justify-center gap-3 p-3">
        {phase === "incoming" ? (
          <>
            <button
              type="button"
              onClick={onAccept}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-green-600 text-sm font-semibold transition-colors hover:bg-green-700"
            >
              <Phone className="h-4 w-4" /> Accepter
            </button>
            <button
              type="button"
              onClick={onHangUp}
              className="flex h-11 flex-1 items-center justify-center gap-2 rounded-lg bg-red-600 text-sm font-semibold transition-colors hover:bg-red-700"
            >
              <PhoneOff className="h-4 w-4" /> Refuser
            </button>
          </>
        ) : (
          <>
            {phase === "active" && (
              <>
                <CallButton
                  label={isMuted ? "Activer le micro" : "Couper le micro"}
                  active={isMuted}
                  onClick={onToggleMute}
                >
                  {isMuted ? (
                    <MicOff className="h-5 w-5" />
                  ) : (
                    <Mic className="h-5 w-5" />
                  )}
                </CallButton>
                <CallButton
                  label={
                    localVideo === "camera"
                      ? "Couper la caméra"
                      : "Activer la caméra"
                  }
                  active={localVideo === "camera"}
                  onClick={() => onSwitchVideo("camera")}
                >
                  {localVideo === "camera" ? (
                    <Video className="h-5 w-5" />
                  ) : (
                    <VideoOff className="h-5 w-5" />
                  )}
                </CallButton>
                <CallButton
                  label={
                    localVideo === "screen"
                      ? "Arrêter le partage d'écran"
                      : "Partager l'écran"
                  }
                  active={localVideo === "screen"}
                  onClick={() => onSwitchVideo("screen")}
                >
                  {localVideo === "screen" ? (
                    <MonitorOff className="h-5 w-5" />
                  ) : (
                    <Monitor className="h-5 w-5" />
                  )}
                </CallButton>
              </>
            )}
            <CallButton label="Raccrocher" danger onClick={onHangUp}>
              <PhoneOff className="h-5 w-5" />
            </CallButton>
          </>
        )}
      </footer>
    </section>
  );
}
