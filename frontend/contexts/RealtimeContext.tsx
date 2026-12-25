"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { io, type Socket } from "socket.io-client";
import { toast } from "sonner";
import { API_BASE } from "@/lib/api-config";
import { notify } from "@/lib/chat";
import { useAuth } from "@/contexts/AuthContext";
import CallOverlay from "@/components/call-overlay";

export type CallKind = "audio" | "video" | "screen";

export interface CallPeer {
  id: string;
  name: string;
  avatar?: string;
}

export interface Call {
  phase: "calling" | "incoming" | "active";
  peer: CallPeer;
  kind: CallKind;
}

interface RealtimeContextType {
  socket: Socket | null;
  call: Call | null;
  startCall: (peer: CallPeer, kind: CallKind) => void;
}

const RealtimeContext = createContext<RealtimeContextType>({
  socket: null,
  call: null,
  startCall: () => {},
});

export const useRealtime = () => useContext(RealtimeContext);

const ICE_SERVERS: RTCIceServer[] = [
  { urls: "stun:stun.l.google.com:19302" },
];
const RING_TIMEOUT_MS = 45_000;

const stopStream = (stream: MediaStream | null) =>
  stream?.getTracks().forEach((track) => track.stop());

const mediaErrorMessage = (error: unknown) => {
  const name = (error as DOMException)?.name;
  if (name === "NotAllowedError") {
    return "Accès refusé. Autorisez le micro, la caméra ou l'écran dans votre navigateur.";
  }
  if (name === "NotFoundError") return "Aucun micro ou caméra détecté.";
  return "Impossible d'accéder au micro ou à la caméra.";
};

function getMedia(constraints: MediaStreamConstraints) {
  // Indisponible hors HTTPS (sauf localhost)
  if (!navigator.mediaDevices) {
    return Promise.reject(new Error("mediaDevices indisponible"));
  }
  return navigator.mediaDevices.getUserMedia(constraints);
}

/**
 * Connexion temps réel unique de l'application : une socket et un appel à la
 * fois, quel que soit la page. La fenêtre d'appel est affichée ici, donc un
 * appel entrant est visible partout et survit à la navigation.
 */
export function RealtimeProvider({ children }: { children: ReactNode }) {
  const { user, isAuthenticated } = useAuth();
  const currentUserId = user?.id || "";

  const [socket, setSocket] = useState<Socket | null>(null);
  const [call, setCallState] = useState<Call | null>(null);
  const [localStream, setLocalStream] = useState<MediaStream | null>(null);
  const [remoteStream, setRemoteStream] = useState<MediaStream | null>(null);
  const [remoteVideo, setRemoteVideo] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [localVideo, setLocalVideo] = useState<"off" | "camera" | "screen">(
    "off"
  );

  // Copies synchrones, lues depuis les écouteurs de socket et WebRTC
  const callRef = useRef<Call | null>(null);
  const socketRef = useRef<Socket | null>(null);
  const pcRef = useRef<RTCPeerConnection | null>(null);
  const localStreamRef = useRef<MediaStream | null>(null);
  const offerRef = useRef<RTCSessionDescriptionInit | null>(null);
  const pendingCandidates = useRef<RTCIceCandidateInit[]>([]);
  const ringTimer = useRef<number>();

  const setCall = useCallback((next: Call | null) => {
    callRef.current = next;
    setCallState(next);
  }, []);

  const cleanUp = useCallback(() => {
    window.clearTimeout(ringTimer.current);
    if (pcRef.current) {
      pcRef.current.onconnectionstatechange = null;
      pcRef.current.close();
      pcRef.current = null;
    }
    stopStream(localStreamRef.current);
    localStreamRef.current = null;
    offerRef.current = null;
    pendingCandidates.current = [];
    setLocalStream(null);
    setRemoteStream(null);
    setRemoteVideo(false);
    setIsMuted(false);
    setLocalVideo("off");
    setCall(null);
  }, [setCall]);

  const hangUp = useCallback(() => {
    const current = callRef.current;
    if (!current) return;
    socketRef.current?.emit(
      current.phase === "incoming" ? "call-declined" : "end-call",
      { to: current.peer.id }
    );
    cleanUp();
  }, [cleanUp]);

  const attachLocalStream = useCallback((stream: MediaStream) => {
    localStreamRef.current = stream;
    setLocalStream(stream);
  }, []);

  const createPeer = useCallback(
    (peerId: string) => {
      const pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      const remote = new MediaStream();
      pc.onicecandidate = ({ candidate }) => {
        if (candidate) {
          socketRef.current?.emit("ice-candidate", { to: peerId, candidate });
        }
      };
      pc.ontrack = ({ track }) => {
        remote.addTrack(track);
        setRemoteStream(remote);
      };
      pc.onconnectionstatechange = () => {
        if (pc.connectionState === "failed" && pcRef.current === pc) {
          toast.error("La connexion de l'appel a été perdue.");
          hangUp();
        }
      };
      pcRef.current = pc;
      return pc;
    },
    [hangUp]
  );

  // Les candidats ICE peuvent arriver avant la description distante
  const applyRemoteDescription = useCallback(
    async (pc: RTCPeerConnection, description: RTCSessionDescriptionInit) => {
      await pc.setRemoteDescription(description);
      const queued = pendingCandidates.current;
      pendingCandidates.current = [];
      await Promise.all(
        queued.map((c) => pc.addIceCandidate(c).catch(() => undefined))
      );
    },
    []
  );

  const startCall = useCallback(
    async (peer: CallPeer, kind: CallKind) => {
      const activeSocket = socketRef.current;
      if (callRef.current) {
        toast.info("Un appel est déjà en cours.");
        return;
      }
      if (!activeSocket?.connected) {
        toast.error("Connexion temps réel indisponible. Réessayez.");
        return;
      }

      const outgoing: Call = { phase: "calling", peer, kind };
      setCall(outgoing);
      try {
        const stream = new MediaStream();
        if (kind === "screen") {
          if (!navigator.mediaDevices?.getDisplayMedia) {
            throw new Error("partage indisponible");
          }
          const display = await navigator.mediaDevices.getDisplayMedia({
            video: true,
          });
          display.getTracks().forEach((track) => stream.addTrack(track));
          // Le micro est facultatif quand on partage son écran
          const mic = await getMedia({ audio: true }).catch(() => null);
          mic?.getTracks().forEach((track) => stream.addTrack(track));
        } else {
          const media = await getMedia({ audio: true, video: kind === "video" });
          media.getTracks().forEach((track) => stream.addTrack(track));
        }

        // Annulé pendant la demande d'autorisation
        if (callRef.current !== outgoing) {
          stopStream(stream);
          return;
        }
        attachLocalStream(stream);
        setLocalVideo(
          kind === "screen" ? "screen" : kind === "video" ? "camera" : "off"
        );

        const pc = createPeer(peer.id);
        stream.getTracks().forEach((track) => pc.addTrack(track, stream));
        // Toujours négocier audio et vidéo : la caméra ou l'écran peuvent
        // ensuite être activés sans nouvelle négociation
        (["audio", "video"] as const).forEach((mediaKind) => {
          if (!stream.getTracks().some((track) => track.kind === mediaKind)) {
            pc.addTransceiver(mediaKind, { direction: "sendrecv" });
          }
        });

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);
        if (callRef.current !== outgoing) return;
        activeSocket.emit("call-user", {
          to: peer.id,
          signalData: offer,
          isVideo: kind === "video",
          isScreenShare: kind === "screen",
        });

        ringTimer.current = window.setTimeout(() => {
          if (callRef.current?.phase === "calling") {
            toast.info(`${peer.name} ne répond pas.`);
            hangUp();
          }
        }, RING_TIMEOUT_MS);
      } catch (error) {
        console.error("Error starting call:", error);
        if (callRef.current === outgoing) {
          cleanUp();
          toast.error(mediaErrorMessage(error));
        }
      }
    },
    [cleanUp, createPeer, hangUp, setCall, attachLocalStream]
  );

  const acceptCall = useCallback(async () => {
    const incoming = callRef.current;
    const offer = offerRef.current;
    if (incoming?.phase !== "incoming" || !offer) return;

    window.clearTimeout(ringTimer.current);
    const answered: Call = { ...incoming, phase: "active" };
    setCall(answered);
    try {
      const wantsVideo = incoming.kind === "video";
      const stream = await getMedia({ audio: true, video: wantsVideo }).catch(
        (error) => {
          // Pas de caméra : on répond quand même en audio
          if (wantsVideo) return getMedia({ audio: true });
          throw error;
        }
      );
      if (callRef.current !== answered) {
        stopStream(stream);
        return;
      }
      attachLocalStream(stream);
      const hasVideo = stream.getVideoTracks().length > 0;
      setLocalVideo(hasVideo ? "camera" : "off");
      setRemoteVideo(incoming.kind !== "audio");

      const pc = createPeer(incoming.peer.id);
      await applyRemoteDescription(pc, offer);
      stream.getTracks().forEach((track) => pc.addTrack(track, stream));
      pc.getTransceivers().forEach((transceiver) => {
        transceiver.direction = "sendrecv";
      });

      const answer = await pc.createAnswer();
      await pc.setLocalDescription(answer);
      socketRef.current?.emit("accept-call", {
        to: incoming.peer.id,
        signalData: answer,
        isVideo: hasVideo,
      });
    } catch (error) {
      console.error("Error accepting call:", error);
      if (callRef.current === answered) {
        toast.error(mediaErrorMessage(error));
        hangUp();
      }
    }
  }, [applyRemoteDescription, createPeer, hangUp, setCall, attachLocalStream]);

  const toggleMute = useCallback(() => {
    const track = localStreamRef.current?.getAudioTracks()[0];
    if (!track) return;
    track.enabled = !track.enabled;
    setIsMuted(!track.enabled);
  }, []);

  // Remplace la piste vidéo envoyée : caméra, écran ou rien
  const switchVideo = useCallback(
    async (target: "camera" | "screen") => {
      const pc = pcRef.current;
      const current = callRef.current;
      const stream = localStreamRef.current;
      if (!pc || !stream || current?.phase !== "active") return;

      const send = async (
        track: MediaStreamTrack | null,
        mode: "off" | "camera" | "screen"
      ) => {
        const sender = pc
          .getTransceivers()
          .find((t) => t.receiver.track.kind === "video")?.sender;
        await sender?.replaceTrack(track);
        stream.getVideoTracks().forEach((old) => {
          old.onended = null;
          old.stop();
          stream.removeTrack(old);
        });
        if (track) stream.addTrack(track);
        // Nouvel objet : l'aperçu local se met à jour
        setLocalStream(new MediaStream(stream.getTracks()));
        setLocalVideo(mode);
        socketRef.current?.emit("call-media", {
          to: current.peer.id,
          video: mode !== "off",
        });
      };

      try {
        if (localVideo === target) {
          await send(null, "off");
          return;
        }
        const media =
          target === "screen"
            ? await navigator.mediaDevices.getDisplayMedia({ video: true })
            : await getMedia({ video: true });
        if (pcRef.current !== pc) {
          stopStream(media);
          return;
        }
        const track = media.getVideoTracks()[0];
        await send(track, target);
        // « Arrêter le partage » depuis la barre du navigateur
        track.onended = () => {
          if (pcRef.current === pc) send(null, "off").catch(() => undefined);
        };
      } catch (error) {
        // Fermer le sélecteur d'écran n'est pas une erreur
        if (target === "screen" && (error as Error)?.name === "NotAllowedError") {
          return;
        }
        toast.error(mediaErrorMessage(error));
      }
    },
    [localVideo]
  );

  useEffect(() => {
    if (!isAuthenticated || !currentUserId) return;

    const nextSocket = io(API_BASE, {
      // Fonction : relue à chaque reconnexion
      auth: (done) => done({ token: localStorage.getItem("authToken") || "" }),
    });
    socketRef.current = nextSocket;
    setSocket(nextSocket);

    const fromPeer = (data: any) =>
      !!callRef.current && data?.from === callRef.current.peer.id;
    const finish = (data: any, message?: string) => {
      if (!fromPeer(data)) return;
      if (message) toast.info(message);
      cleanUp();
    };

    nextSocket.on("incoming-call", (data: any) => {
      if (callRef.current) {
        nextSocket.emit("call-busy", { to: data.from });
        return;
      }
      offerRef.current = data.signal;
      pendingCandidates.current = [];
      setCall({
        phase: "incoming",
        peer: { id: data.from, name: data.fromName, avatar: data.fromAvatar },
        kind: data.isScreenShare ? "screen" : data.isVideo ? "video" : "audio",
      });
      if (document.hidden) notify("Appel entrant", `${data.fromName} vous appelle`);
      ringTimer.current = window.setTimeout(() => {
        if (callRef.current?.phase === "incoming") cleanUp();
      }, RING_TIMEOUT_MS + 5_000);
    });

    nextSocket.on("call-accepted", async (data: any) => {
      const pc = pcRef.current;
      const current = callRef.current;
      if (!pc || !fromPeer(data) || current?.phase !== "calling") return;
      window.clearTimeout(ringTimer.current);
      try {
        await applyRemoteDescription(pc, data.signal);
        setRemoteVideo(!!data.isVideo);
        setCall({ ...current, phase: "active" });
      } catch (error) {
        console.error("Error connecting call:", error);
        toast.error("L'appel n'a pas pu être établi.");
        hangUp();
      }
    });

    nextSocket.on("ice-candidate", (data: any) => {
      if (!fromPeer(data) || !data.candidate) return;
      const pc = pcRef.current;
      if (pc?.remoteDescription) {
        pc.addIceCandidate(data.candidate).catch(() => undefined);
      } else {
        pendingCandidates.current.push(data.candidate);
      }
    });

    nextSocket.on("call-media", (data: any) => {
      if (fromPeer(data)) setRemoteVideo(!!data.video);
    });
    nextSocket.on("call-ended", (data: any) => finish(data, "Appel terminé."));
    nextSocket.on("call-declined", (data: any) => finish(data, "Appel refusé."));
    nextSocket.on("call-busy", (data: any) =>
      finish(data, "Votre correspondant est déjà en appel.")
    );
    nextSocket.on("call-unavailable", (data: any) =>
      finish(data, "Votre correspondant n'est pas connecté.")
    );
    nextSocket.on("call-handled", () => {
      if (callRef.current?.phase === "incoming") cleanUp();
    });

    nextSocket.on("match-request-updated", (data: any) => {
      if (data?.status === "accepted") toast.success(data.message);
      else toast.info(data?.message || "Votre demande a été mise à jour.");
    });
    nextSocket.on("match-request-created", (data: any) => {
      toast.info(
        `${data?.requesterName} vous demande une session de ${data?.subjectName}.`
      );
    });

    return () => {
      hangUp();
      nextSocket.disconnect();
      socketRef.current = null;
      setSocket(null);
    };
  }, [
    isAuthenticated,
    currentUserId,
    applyRemoteDescription,
    cleanUp,
    hangUp,
    setCall,
  ]);

  const value = useMemo(
    () => ({ socket, call, startCall }),
    [socket, call, startCall]
  );

  return (
    <RealtimeContext.Provider value={value}>
      {children}
      {call && (
        <CallOverlay
          call={call}
          localStream={localStream}
          remoteStream={remoteStream}
          remoteVideo={remoteVideo}
          localVideo={localVideo}
          isMuted={isMuted}
          onAccept={acceptCall}
          onHangUp={hangUp}
          onToggleMute={toggleMute}
          onSwitchVideo={switchVideo}
        />
      )}
    </RealtimeContext.Provider>
  );
}
