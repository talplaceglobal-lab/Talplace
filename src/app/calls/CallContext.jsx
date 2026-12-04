"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from "react";
import {
  PhoneOff,
  Video,
  VideoOff,
  Mic,
  MicOff,
  X,
  Check,
  Hand,
  Volume2,
  VolumeX,
} from "lucide-react";
import { getCurrentUser } from "../../lib/auth";
import { getSupportSocket } from "../../lib/supportSocket";

const CallContext = createContext(null);

const ICE_SERVERS = [
  {
    urls: "stun:stun.l.google.com:19302",
  },
];

function stopStream(stream) {
  stream?.getTracks?.().forEach((track) => track.stop());
}

function callErrorMessage(error) {
  if (error?.name === "NotAllowedError" || error?.name === "PermissionDeniedError") {
    return "Please allow access to your microphone and camera to make this call.";
  }

  if (error?.name === "NotFoundError" || error?.name === "DevicesNotFoundError") {
    return "No suitable microphone or camera was found on this device.";
  }

  if (error?.name === "NotReadableError") {
    return "Your microphone or camera may already be in use by another application.";
  }

  return error?.message || "Unable to complete the call.";
}

export function CallProvider({ children }) {
  const [call, setCall] = useState(null);
  const [localStream, setLocalStream] = useState(null);
  const [remoteStream, setRemoteStream] = useState(null);
  const [isMuted, setIsMuted] = useState(false);
  const [cameraOff, setCameraOff] = useState(false);
  const [callError, setCallError] = useState("");

  const socketRef = useRef(null);
  const peerRef = useRef(null);
  const callRef = useRef(null);
  const localStreamRef = useRef(null);
  const remoteStreamRef = useRef(null);
  const pendingIceRef = useRef([]);
  const localVideoRef = useRef(null);
  const remoteVideoRef = useRef(null);
  const remoteAudioRef = useRef(null);

  const updateCall = useCallback((nextCall) => {
    callRef.current = nextCall;
    setCall(nextCall);
  }, []);

  const cleanupMedia = useCallback(() => {
    if (peerRef.current) {
      peerRef.current.ontrack = null;
      peerRef.current.onicecandidate = null;
      peerRef.current.onconnectionstatechange = null;
      peerRef.current.close();
      peerRef.current = null;
    }

    stopStream(localStreamRef.current);
    stopStream(remoteStreamRef.current);

    localStreamRef.current = null;
    remoteStreamRef.current = null;
    pendingIceRef.current = [];

    setLocalStream(null);
    setRemoteStream(null);
    setIsMuted(false);
    setCameraOff(false);
  }, []);

  const clearCall = useCallback(() => {
    cleanupMedia();
    updateCall(null);
  }, [cleanupMedia, updateCall]);

  const createPeerConnection = useCallback((callId) => {
    if (peerRef.current) return peerRef.current;

    const socket = socketRef.current;

    if (!socket?.connected) {
      throw new Error("Your connection to TalPlace was lost.");
    }

    const peer = new RTCPeerConnection({
      iceServers: ICE_SERVERS,
    });

    const local = localStreamRef.current;

    if (!local) {
      throw new Error("Your microphone or camera is not ready.");
    }

    local.getTracks().forEach((track) => {
      peer.addTrack(track, local);
    });

    const remote = new MediaStream();
    remoteStreamRef.current = remote;
    setRemoteStream(remote);

    peer.ontrack = (event) => {
      const incomingStream = event.streams?.[0];

      if (incomingStream) {
        remoteStreamRef.current = incomingStream;
        setRemoteStream(incomingStream);
        return;
      }

      if (
        remoteStreamRef.current &&
        !remoteStreamRef.current.getTracks().some(
          (track) => track.id === event.track.id
        )
      ) {
        remoteStreamRef.current.addTrack(event.track);
        setRemoteStream(remoteStreamRef.current);
      }
    };

    peer.onicecandidate = (event) => {
      if (!event.candidate || !socket.connected) return;

      socket.emit("call:ice-candidate", {
        callId,
        data: event.candidate.toJSON(),
      });
    };

    peer.onconnectionstatechange = () => {
      if (callRef.current?.callId !== callId) return;

      if (peer.connectionState === "connected") {
        updateCall({
          ...callRef.current,
          status: "connected",
        });
        setCallError("");
      } else if (peer.connectionState === "failed") {
        setCallError(
          "The connection could not be established. Please try again."
        );
      }
    };

    peerRef.current = peer;
    return peer;
  }, [updateCall]);

  const addPendingIceCandidates = useCallback(async (peer) => {
    const candidates = pendingIceRef.current.splice(0);

    for (const candidate of candidates) {
      try {
        await peer.addIceCandidate(new RTCIceCandidate(candidate));
      } catch (error) {
        console.error("Unable to add queued call candidate:", error);
      }
    }
  }, []);

  const emitSignal = useCallback((eventName, payload) => {
    const socket = socketRef.current;

    return new Promise((resolve, reject) => {
      if (!socket?.connected) {
        reject(new Error("Your connection to TalPlace was lost."));
        return;
      }

      socket.emit(eventName, payload, (result) => {
        if (!result?.ok) {
          reject(new Error(result?.error || "Call signaling failed."));
          return;
        }

        resolve(result);
      });
    });
  }, []);

  const startCall = useCallback(async ({
    conversationId,
    mode,
    name,
    avatar,
  }) => {
    if (!["audio", "video"].includes(mode)) {
      throw new Error("Choose an audio or video call.");
    }

    const socket = socketRef.current;

    if (!socket?.connected) {
      setCallError("Please sign in and reconnect before making a call.");
      return;
    }

    if (callRef.current) {
      setCallError("You are already in a call.");
      return;
    }

    setCallError("");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: mode === "video",
      });

      localStreamRef.current = stream;
      setLocalStream(stream);

      const result = await new Promise((resolve, reject) => {
        socket.emit(
          "call:start",
          {
            conversationId: String(conversationId),
            mode,
          },
          (response) => {
            if (!response?.ok) {
              reject(
                new Error(response?.error || "Unable to start this call.")
              );
              return;
            }

            resolve(response);
          }
        );
      });

      updateCall({
        callId: result.callId,
        conversationId: String(conversationId),
        mode,
        name: name || "TalPlace User",
        avatar: avatar || "U",
        direction: "outgoing",
        status: "ringing",
      });
    } catch (error) {
      cleanupMedia();
      setCallError(callErrorMessage(error));
    }
  }, [cleanupMedia, updateCall]);

  const acceptCall = useCallback(async () => {
    const current = callRef.current;
    const socket = socketRef.current;

    if (
      !current?.callId ||
      current.direction !== "incoming" ||
      !socket?.connected
    ) {
      return;
    }

    setCallError("");

    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: true,
        video: current.mode === "video",
      });

      localStreamRef.current = stream;
      setLocalStream(stream);

      // Prepare the peer before accepting so an incoming offer
      // cannot arrive before the recipient is ready.
      createPeerConnection(current.callId);

      const result = await new Promise((resolve, reject) => {
        socket.emit(
          "call:accept",
          { callId: current.callId },
          (response) => {
            if (!response?.ok) {
              reject(
                new Error(response?.error || "This call is no longer available.")
              );
              return;
            }

            resolve(response);
          }
        );
      });

      if (result?.ok) {
        updateCall({ ...current, status: "connecting" });
      }
    } catch (error) {
      setCallError(callErrorMessage(error));

      if (socket?.connected && current.callId) {
        socket.emit("call:decline", { callId: current.callId });
      }

      clearCall();
    }
  }, [clearCall, createPeerConnection, updateCall]);

  const declineCall = useCallback(() => {
    const current = callRef.current;
    const socket = socketRef.current;

    if (current?.callId && socket?.connected) {
      socket.emit("call:decline", { callId: current.callId });
    }

    clearCall();
  }, [clearCall]);

  const endCall = useCallback(() => {
    const current = callRef.current;
    const socket = socketRef.current;

    if (current?.callId && socket?.connected) {
      socket.emit("call:end", { callId: current.callId });
    }

    clearCall();
  }, [clearCall]);

  const toggleMute = useCallback(() => {
    const nextMuted = !isMuted;

    localStreamRef.current?.getAudioTracks().forEach((track) => {
      track.enabled = !nextMuted;
    });

    setIsMuted(nextMuted);
  }, [isMuted]);

  const toggleCamera = useCallback(() => {
    const nextCameraOff = !cameraOff;

    localStreamRef.current?.getVideoTracks().forEach((track) => {
      track.enabled = !nextCameraOff;
    });

    setCameraOff(nextCameraOff);
  }, [cameraOff]);

  useEffect(() => {
    if (localVideoRef.current && localStream) {
      localVideoRef.current.srcObject = localStream;
    }

    if (remoteVideoRef.current && remoteStream) {
      remoteVideoRef.current.srcObject = remoteStream;
    }

    if (remoteAudioRef.current && remoteStream) {
      remoteAudioRef.current.srcObject = remoteStream;
    }
  }, [localStream, remoteStream, call?.mode]);

  useEffect(() => {
    let cancelled = false;

    const socket = getSupportSocket();
    socketRef.current = socket;

    const onIncoming = (data) => {
      if (callRef.current) {
        socket.emit("call:decline", { callId: data.callId });
        return;
      }

      setCallError("");

      updateCall({
        callId: data.callId,
        conversationId: data.conversationId,
        mode: data.mode,
        name: data.caller?.name || "TalPlace User",
        avatar: data.caller?.name?.charAt(0) || "U",
        direction: "incoming",
        status: "ringing",
      });
    };

    const onAccepted = async (data) => {
      const current = callRef.current;

      if (
        !current ||
        current.callId !== data.callId ||
        current.direction !== "outgoing"
      ) {
        return;
      }

      try {
        updateCall({ ...current, status: "connecting" });

        const peer = createPeerConnection(data.callId);
        const offer = await peer.createOffer();

        await peer.setLocalDescription(offer);

        await emitSignal("call:offer", {
          callId: data.callId,
          data: {
            type: peer.localDescription.type,
            sdp: peer.localDescription.sdp,
          },
        });
      } catch (error) {
        setCallError(callErrorMessage(error));
        endCall();
      }
    };

    const onOffer = async (data) => {
      const current = callRef.current;

      if (!current || current.callId !== data.callId) return;

      try {
        const peer = peerRef.current || createPeerConnection(data.callId);

        await peer.setRemoteDescription(
          new RTCSessionDescription(data.data)
        );

        await addPendingIceCandidates(peer);

        const answer = await peer.createAnswer();
        await peer.setLocalDescription(answer);

        await emitSignal("call:answer", {
          callId: data.callId,
          data: {
            type: peer.localDescription.type,
            sdp: peer.localDescription.sdp,
          },
        });

        updateCall({ ...current, status: "connecting" });
      } catch (error) {
        setCallError(callErrorMessage(error));
        endCall();
      }
    };

    const onAnswer = async (data) => {
      const current = callRef.current;
      const peer = peerRef.current;

      if (!current || current.callId !== data.callId || !peer) return;

      try {
        await peer.setRemoteDescription(
          new RTCSessionDescription(data.data)
        );

        await addPendingIceCandidates(peer);
        updateCall({ ...current, status: "connecting" });
      } catch (error) {
        setCallError(callErrorMessage(error));
        endCall();
      }
    };

    const onIceCandidate = async (data) => {
      const current = callRef.current;

      if (!current || current.callId !== data.callId) return;

      const peer = peerRef.current;

      if (!peer || !peer.remoteDescription) {
        pendingIceRef.current.push(data.data);
        return;
      }

      try {
        await peer.addIceCandidate(new RTCIceCandidate(data.data));
      } catch (error) {
        console.error("Unable to add call candidate:", error);
      }
    };

    const onEnded = (data) => {
      const current = callRef.current;

      if (!current || current.callId !== data.callId) return;

      clearCall();

      if (data.status === "missed") {
        setCallError("There was no answer to your call.");
      } else if (data.status === "declined") {
        setCallError("Your call was declined.");
      } else if (data.status === "disconnected") {
        setCallError(data.reason || "The other participant disconnected.");
      }
    };

    const onConnectError = (error) => {
      console.error("Calling socket connection failed:", error);
    };

    const onDisconnect = () => {
      if (callRef.current) {
        clearCall();
        setCallError("Your calling connection was interrupted.");
      }
    };

    socket.on("call:incoming", onIncoming);
    socket.on("call:accepted", onAccepted);
    socket.on("call:offer", onOffer);
    socket.on("call:answer", onAnswer);
    socket.on("call:ice-candidate", onIceCandidate);
    socket.on("call:ended", onEnded);
    socket.on("connect_error", onConnectError);
    socket.on("disconnect", onDisconnect);

    const checkAuthentication = async () => {
      const user = await getCurrentUser();

      if (cancelled) return;

      if (user) {
        if (!socket.connected) socket.connect();
      } else {
        if (callRef.current) clearCall();
        if (socket.connected) socket.disconnect();
      }
    };

    checkAuthentication();

    const onAuthChanged = () => {
      checkAuthentication();
    };

    window.addEventListener("authChanged", onAuthChanged);
    window.addEventListener("focus", onAuthChanged);

    return () => {
      cancelled = true;

      window.removeEventListener("authChanged", onAuthChanged);
      window.removeEventListener("focus", onAuthChanged);

      socket.off("call:incoming", onIncoming);
      socket.off("call:accepted", onAccepted);
      socket.off("call:offer", onOffer);
      socket.off("call:answer", onAnswer);
      socket.off("call:ice-candidate", onIceCandidate);
      socket.off("call:ended", onEnded);
      socket.off("connect_error", onConnectError);
      socket.off("disconnect", onDisconnect);

      cleanupMedia();
    };
  }, [
    addPendingIceCandidates,
    cleanupMedia,
    clearCall,
    createPeerConnection,
    emitSignal,
    endCall,
    updateCall,
  ]);

  const value = {
    call,
    callError,
    clearCallError: () => setCallError(""),
    startCall,
    acceptCall,
    declineCall,
    endCall,
    toggleMute,
    toggleCamera,
    isMuted,
    cameraOff,
  };

  return (
    <CallContext.Provider value={value}>
      {children}
      <CallInterface
        key={call?.callId ?? "no-call"}
        call={call}
        callError={callError}
        localVideoRef={localVideoRef}
        remoteVideoRef={remoteVideoRef}
        remoteAudioRef={remoteAudioRef}
        isMuted={isMuted}
        cameraOff={cameraOff}
        acceptCall={acceptCall}
        declineCall={declineCall}
        endCall={endCall}
        toggleMute={toggleMute}
        toggleCamera={toggleCamera}
        clearCallError={() => setCallError("")}
      />
    </CallContext.Provider>
  );
}

function CallInterface({
  call,
  callError,
  localVideoRef,
  remoteVideoRef,
  remoteAudioRef,
  isMuted,
  cameraOff,
  acceptCall,
  declineCall,
  endCall,
  toggleMute,
  toggleCamera,
  clearCallError,
}) {
  const [handRaised, setHandRaised] = useState(false);
  const [speakerEnabled, setSpeakerEnabled] = useState(true);
  const [duration, setDuration] = useState(0);

  const callId = call?.callId;
  const callStatus = call?.status;

  const connected = callStatus === "connected";
  const incoming = call?.direction === "incoming";

  useEffect(() => {
    if (callStatus !== "connected") return;

    const startedAt = Date.now();

    const updateDuration = () => {
      setDuration(Math.floor((Date.now() - startedAt) / 1000));
    };

    updateDuration();

    const interval = window.setInterval(updateDuration, 1000);

    return () => window.clearInterval(interval);
  }, [callId, callStatus]);

  useEffect(() => {
    if (remoteAudioRef.current) {
      remoteAudioRef.current.muted = !speakerEnabled;
    }
  }, [speakerEnabled, remoteAudioRef, call?.callId]);

  if (!call && !callError) return null;

  if (!call) {
    return (
      <div className="fixed inset-x-4 bottom-4 z-[120] mx-auto flex max-w-md items-start gap-3 rounded-2xl border border-white/10 bg-[#171717] p-4 text-white shadow-2xl">
        <p className="flex-1 text-sm leading-6 text-slate-300">
          {callError}
        </p>
        <button
          type="button"
          onClick={clearCallError}
          aria-label="Dismiss call message"
          className="rounded-full p-1 text-slate-400 hover:bg-white/10 hover:text-white"
        >
          <X size={20} />
        </button>
      </div>
    );
  }

  const minutes = Math.floor(duration / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (duration % 60).toString().padStart(2, "0");

  const statusText =
    call.status === "ringing"
      ? incoming
        ? "Incoming call"
        : "Calling..."
      : connected
        ? `${minutes}:${seconds}`
        : "Connecting...";

  return (
    <div className="fixed inset-0 z-[110] h-[100dvh] w-screen overflow-hidden bg-[#080808] text-white">
      <div className="flex h-full min-h-0 w-full flex-col">
        <header className="relative z-20 flex shrink-0 items-center justify-between gap-3 px-4 pb-3 pt-[max(1rem,env(safe-area-inset-top))] sm:px-8 sm:pb-5">
          <div className="min-w-0">
            <p className="truncate text-base font-semibold sm:text-xl">
              {call.name || "TalPlace User"}
            </p>
            <p className="mt-1 text-xs text-neutral-400 sm:text-sm">
              {call.mode === "video" ? "Video call" : "Audio call"}
              {" | "}
              {statusText}
            </p>
          </div>

          <div className="flex shrink-0 items-center gap-2 rounded-full bg-white/10 px-3 py-2 text-xs text-neutral-200">
            <span className="h-2 w-2 rounded-full bg-green-400" />
            2 people
          </div>
        </header>

        <main className="relative flex min-h-0 flex-1 items-center justify-center overflow-hidden bg-[#080808]">
          {call.mode === "video" ? (
            <>
              <video
                ref={remoteVideoRef}
                autoPlay
                playsInline
                muted
                className="absolute inset-0 h-full w-full object-cover"
              />

              <div className="absolute inset-x-0 top-0 z-10 h-28 bg-gradient-to-b from-black/50 to-transparent sm:h-40" />

              <video
                ref={localVideoRef}
                autoPlay
                playsInline
                muted
                className="absolute bottom-5 right-4 z-20 h-32 w-24 rounded-2xl border border-white/25 bg-[#202020] object-cover shadow-xl sm:bottom-8 sm:right-8 sm:h-52 sm:w-40 lg:h-64 lg:w-48"
              />

              {!connected && (
                <div className="absolute inset-x-0 top-1/2 z-10 -translate-y-1/2 text-center">
                  <p className="rounded-full bg-black/50 px-5 py-3 text-sm text-white">
                    {statusText}
                  </p>
                </div>
              )}
            </>
          ) : (
            <div className="flex w-full flex-col items-center justify-center px-5 pb-8 text-center">
              <div className="relative flex h-36 w-36 items-center justify-center rounded-full border-[5px] border-green-500/80 bg-green-500 text-5xl font-semibold text-white shadow-[0_0_45px_rgba(34,197,94,0.2)] sm:h-48 sm:w-48 sm:text-7xl">
                {call.avatar || call.name?.charAt(0)?.toUpperCase() || "U"}

                {isMuted && (
                  <span className="absolute -right-1 top-0 flex h-11 w-11 items-center justify-center rounded-full border-4 border-[#080808] bg-neutral-200 text-black">
                    <MicOff size={19} />
                  </span>
                )}
              </div>

              <h2 className="mt-7 text-2xl font-semibold sm:text-4xl">
                {call.name || "TalPlace User"}
              </h2>

              <p className="mt-2 text-sm text-neutral-400 sm:text-base">
                {connected ? "Connected" : statusText}
              </p>
            </div>
          )}

          <audio
            ref={remoteAudioRef}
            autoPlay
            muted={!speakerEnabled}
          />
        </main>

        <footer className="relative z-20 w-full shrink-0 bg-[#080808] px-3 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 sm:px-8 sm:pb-8 sm:pt-5">
          {callError && (
            <p className="mx-auto mb-3 max-w-xl rounded-xl bg-red-950/70 px-4 py-3 text-center text-sm text-red-200">
              {callError}
            </p>
          )}

          {incoming && call.status === "ringing" ? (
            <div className="mx-auto flex w-full max-w-xl gap-3">
              <button
                type="button"
                onClick={declineCall}
                className="flex h-16 flex-1 items-center justify-center gap-2 rounded-2xl bg-red-600 font-semibold text-white hover:bg-red-500"
              >
                <PhoneOff size={21} />
                Decline
              </button>

              <button
                type="button"
                onClick={acceptCall}
                className="flex h-16 flex-1 items-center justify-center gap-2 rounded-2xl bg-green-600 font-semibold text-white hover:bg-green-500"
              >
                <Check size={21} />
                Accept
              </button>
            </div>
          ) : (
            <div className="mx-auto flex w-full max-w-xl flex-col gap-2.5 sm:gap-4">
              <button
                type="button"
                onClick={toggleMute}
                aria-label={isMuted ? "Unmute microphone" : "Mute microphone"}
                className={`flex min-h-16 w-full items-center justify-center gap-3 rounded-2xl px-5 py-3 font-semibold transition-colors sm:min-h-20 ${
                  isMuted
                    ? "bg-green-500 text-white hover:bg-green-400"
                    : "bg-[#f2b6b8] text-[#381b1c] hover:bg-[#f5c4c5]"
                }`}
              >
                {isMuted ? <Mic size={24} /> : <MicOff size={24} />}
                <span className="text-base sm:text-lg">
                  {isMuted ? "Unmute" : "Mute"}
                </span>
              </button>

              <div className="grid grid-cols-2 gap-2.5 sm:gap-4">
                <button
                  type="button"
                  onClick={() => setHandRaised((current) => !current)}
                  aria-pressed={handRaised}
                  className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl font-medium transition-colors sm:min-h-20 ${
                    handRaised
                      ? "bg-amber-500 text-black"
                      : "bg-[#353535] text-white hover:bg-[#454545]"
                  }`}
                >
                  <Hand size={23} />
                  <span className="text-xs sm:text-sm">
                    {handRaised ? "Hand raised" : "Raise hand"}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setSpeakerEnabled((current) => !current)}
                  aria-pressed={speakerEnabled}
                  className={`flex min-h-16 flex-col items-center justify-center gap-1 rounded-2xl font-medium transition-colors sm:min-h-20 ${
                    speakerEnabled
                      ? "bg-[#353535] text-white hover:bg-[#454545]"
                      : "bg-amber-500 text-black"
                  }`}
                >
                  {speakerEnabled ? (
                    <Volume2 size={23} />
                  ) : (
                    <VolumeX size={23} />
                  )}
                  <span className="text-xs sm:text-sm">
                    {speakerEnabled ? "Audio on" : "Audio off"}
                  </span>
                </button>
              </div>

              {call.mode === "video" && (
                <button
                  type="button"
                  onClick={toggleCamera}
                  aria-label={cameraOff ? "Turn camera on" : "Turn camera off"}
                  className="flex min-h-12 items-center justify-center gap-2 rounded-xl bg-[#252525] text-sm font-medium text-white hover:bg-[#353535]"
                >
                  {cameraOff ? <Video size={20} /> : <VideoOff size={20} />}
                  {cameraOff ? "Turn camera on" : "Turn camera off"}
                </button>
              )}

              <button
                type="button"
                onClick={endCall}
                aria-label="End call"
                className="flex h-14 w-full items-center justify-center rounded-full bg-red-600 text-white transition-colors hover:bg-red-500 sm:h-16"
              >
                <PhoneOff size={25} />
                <span className="sr-only">End call</span>
              </button>
            </div>
          )}
        </footer>
      </div>
    </div>
  );
}

export function useCalls() {
  const context = useContext(CallContext);

  if (!context) {
    throw new Error("useCalls must be used inside CallProvider.");
  }

  return context;
}
