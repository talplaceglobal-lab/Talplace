
"use client";

import { useEffect, useRef, useState } from "react";
import {
    Headset,
    MessageCircle,
    Send,
    X,
    Mic,
} from "lucide-react";
import { getSupportSocket } from "@/lib/supportSocket";

const API_URL =
    process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000/api";

async function apiRequest(path, options = {}) {
    const response = await fetch(`${API_URL}${path}`, {
        ...options,
        credentials: "include",
        headers: {
            "Content-Type": "application/json",
            ...options.headers,
        },
    });

    const data = await response.json().catch(() => ({}));

    if (!response.ok) {
        throw new Error(data.error || "Something went wrong.");
    }

    return data;
}

function formatTime(value) {
    if (!value) return "";

    return new Date(value).toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
    });
}

export default function LiveSupportChat() {
    // Main live support visibility
    const [open, setOpen] = useState(false);

    // Chat window visibility
    const [chatOpen, setChatOpen] = useState(false);

    // Voice input state
    const [voiceListening, setVoiceListening] = useState(false);

    const [conversation, setConversation] = useState(null);
    const [messages, setMessages] = useState([]);
    const [draft, setDraft] = useState("");
    const [loading, setLoading] = useState(false);
    const [sending, setSending] = useState(false);
    const [error, setError] = useState("");

    const endRef = useRef(null);
    const recognitionRef = useRef(null);

    // ==========================================
    // LOAD SUPPORT CONVERSATION
    // ==========================================

    useEffect(() => {
        if (!open) return;

        let cancelled = false;
        let currentConversationId = null;

        const socket = getSupportSocket();

        async function loadChat() {
            setLoading(true);
            setError("");

            try {
                const result = await apiRequest(
                    "/api/support/conversations",
                    { method: "GET" }
                );

                if (cancelled) return;

                let current = result.conversations?.find(
                    (item) => item.status !== "Resolved"
                );

                // Create a conversation if none exists
                if (!current) {
                    const created = await apiRequest(
                        "/api/support/conversations",
                        {
                            method: "POST",
                            body: JSON.stringify({
                                subject: "Live support",
                            }),
                        }
                    );

                    if (cancelled) return;

                    current = created.conversation;
                }

                currentConversationId = current.id;

                setConversation(current);

                // Load previous messages
                const history = await apiRequest(
                    `/api/support/conversations/${current.id}/messages`
                );

                if (cancelled) return;

                setMessages(history.messages || []);

                socket.connect();

                const joinConversation = () => {
                    socket.emit(
                        "support:join",
                        currentConversationId,
                        (result) => {
                            if (!result?.ok) {
                                setError(
                                    result?.error ||
                                    "Unable to join chat."
                                );
                            }
                        }
                    );
                };

                const handleMessage = (message) => {
                    if (
                        message.conversationId !==
                        currentConversationId
                    ) {
                        return;
                    }

                    setMessages((previous) =>
                        previous.some(
                            (item) => item.id === message.id
                        )
                            ? previous
                            : [...previous, message]
                    );
                };

                const handleStatus = (event) => {
                    if (
                        event.conversationId !==
                        currentConversationId
                    ) {
                        return;
                    }

                    setConversation((previous) =>
                        previous
                            ? {
                                ...previous,
                                status: event.status,
                            }
                            : previous
                    );
                };

                socket.on("connect", joinConversation);
                socket.on("support:message", handleMessage);
                socket.on("support:status", handleStatus);

                socket.__supportJoinHandler = joinConversation;
                socket.__supportMessageHandler = handleMessage;
                socket.__supportStatusHandler = handleStatus;

                // Join immediately if already connected
                if (socket.connected) {
                    joinConversation();
                }
            } catch (err) {
                if (!cancelled) {
                    setError(
                        err.message ||
                        "Unable to load support chat. Please sign in and try again."
                    );
                }
            } finally {
                if (!cancelled) {
                    setLoading(false);
                }
            }
        }

        loadChat();

        return () => {
            cancelled = true;

            if (socket.__supportJoinHandler) {
                socket.off(
                    "connect",
                    socket.__supportJoinHandler
                );
                delete socket.__supportJoinHandler;
            }

            if (socket.__supportMessageHandler) {
                socket.off(
                    "support:message",
                    socket.__supportMessageHandler
                );
                delete socket.__supportMessageHandler;
            }

            if (socket.__supportStatusHandler) {
                socket.off(
                    "support:status",
                    socket.__supportStatusHandler
                );
                delete socket.__supportStatusHandler;
            }
        };
    }, [open]);

    // ==========================================
    // AUTO SCROLL MESSAGES
    // ==========================================

    useEffect(() => {
        if (chatOpen) {
            endRef.current?.scrollIntoView({
                behavior: "smooth",
            });
        }
    }, [messages, chatOpen]);

    // ==========================================
    // CLOSE LIVE SUPPORT
    // ==========================================

    function closeLiveSupport() {
        recognitionRef.current?.stop();
        recognitionRef.current = null;

        setVoiceListening(false);
        setChatOpen(false);
        setOpen(false);
        setError("");
    }

    // ==========================================
    // VOICE INPUT
    // ==========================================

    function startVoiceInput() {
        const SpeechRecognition =
            window.SpeechRecognition ||
            window.webkitSpeechRecognition;

        if (!SpeechRecognition) {
            setError(
                "Voice input is not supported by this browser."
            );
            return;
        }

        recognitionRef.current?.stop();

        const recognition = new SpeechRecognition();

        recognition.lang = "en-US";
        recognition.continuous = false;
        recognition.interimResults = false;

        recognition.onstart = () => {
            setVoiceListening(true);
            setError("");
        };

        recognition.onresult = (event) => {
            const transcript =
                event.results[0][0].transcript;

            setDraft((previous) =>
                previous
                    ? `${previous} ${transcript}`
                    : transcript
            );

            setChatOpen(true);
        };

        recognition.onerror = () => {
            setError(
                "Unable to access microphone. Please try again."
            );
        };

        recognition.onend = () => {
            setVoiceListening(false);
            recognitionRef.current = null;
        };

        recognitionRef.current = recognition;
        recognition.start();
    }

    // ==========================================
    // SEND MESSAGE
    // ==========================================

    async function sendMessage(event) {
        event.preventDefault();

        const body = draft.trim();

        if (!body || !conversation || sending) return;

        if (conversation.status === "Resolved") {
            setError(
                "This chat is resolved. Start a new conversation."
            );
            return;
        }

        setSending(true);
        setError("");

        try {
            const result = await apiRequest(
                `/api/support/conversations/${conversation.id}/messages`,
                {
                    method: "POST",
                    body: JSON.stringify({ body }),
                }
            );

            setMessages((previous) =>
                previous.some(
                    (item) => item.id === result.message.id
                )
                    ? previous
                    : [...previous, result.message]
            );

            setDraft("");
        } catch (err) {
            setError(
                err.message || "Message could not be sent."
            );
        } finally {
            setSending(false);
        }
    }

    // ==========================================
    // MAIN UI
    // ==========================================

    return (
        <>
            {/* =====================================
                CLOSED STATE - FLOATING ICON
            ====================================== */}

            {!open && (
                <div className="fixed bottom-34 right-5 z-[100]">
                    <button
                        type="button"
                        onClick={() => {
                            setError("");
                            setOpen(true);
                            setChatOpen(false);
                        }}
                        aria-label="Open live support"
                        title="Live Support"
                        className="flex h-16 w-16 items-center justify-center rounded-full bg-[#034361] text-white shadow-2xl transition-all duration-300 hover:scale-110 hover:shadow-xl focus:outline-none focus:ring-4 focus:ring-[#034361]/30"
                    >
                        <MessageCircle
                            size={30}
                            strokeWidth={2}
                        />
                    </button>
                </div>
            )}

            {/* =====================================
                FULL SCREEN LIVE SUPPORT
            ====================================== */}

            {open && (
                <div className="fixed inset-0 z-[100] flex flex-col overflow-hidden bg-black">

                    {/* MAIN LIVE SCREEN */}

                    <div className="relative flex flex-1 items-center justify-center">

                        {/* CENTER LOADING INDICATOR */}

                        <div className="flex flex-col items-center gap-3">

                            {loading ? (
                                <div className="h-9 w-9 animate-spin rounded-full border-4 border-[#034361]/30 border-t-[#034361]" />
                            ) : (
                                <div className="flex h-16 w-16 items-center justify-center rounded-full bg-[#034361]/20">
                                    <Headset
                                        size={30}
                                        className="text-[#034361]"
                                    />
                                </div>
                            )}

                            <p className="text-sm text-gray-500">
                                {loading
                                    ? "Connecting to support..."
                                    : conversation?.status === "Resolved"
                                        ? "Conversation resolved"
                                        : "Live Support"}
                            </p>

                        </div>

                        {/* CHAT AND SPEAK BUTTONS */}

                        <div className="absolute bottom-44 right-5 flex flex-col items-end gap-4">

                            {/* CHAT BUTTON */}

                            <button
                                type="button"
                                onClick={() => {
                                    setError("");
                                    setChatOpen(true);
                                }}
                                className="flex min-w-[200px] items-center gap-4 rounded-full bg-[#034361] px-5 py-5 text-white shadow-xl transition-all duration-200 hover:brightness-110 active:scale-95"
                            >
                                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15">
                                    <MessageCircle
                                        size={23}
                                        fill="currentColor"
                                    />
                                </span>

                                <span className="text-lg font-semibold">
                                    Chat
                                </span>
                            </button>

                            {/* SPEAK BUTTON */}

                            <button
                                type="button"
                                onClick={startVoiceInput}
                                className={`flex min-w-[200px] items-center gap-4 rounded-full px-5 py-5 text-white shadow-xl transition-all duration-200 active:scale-95 ${
                                    voiceListening
                                        ? "bg-red-600"
                                        : "bg-[#034361] hover:brightness-110"
                                }`}
                            >
                                <span className="flex h-9 w-9 items-center justify-center rounded-full bg-white/15">
                                    <Mic size={25} />
                                </span>

                                <span className="text-lg font-semibold">
                                    {voiceListening
                                        ? "Listening..."
                                        : "Speak"}
                                </span>
                            </button>

                        </div>

                        {/* CANCEL BUTTON */}

                        <button
                            type="button"
                            onClick={closeLiveSupport}
                            aria-label="Cancel live support"
                            title="Close Live Support"
                            className="absolute bottom-12 right-7 flex h-[100px] w-[100px] items-center justify-center rounded-full border border-white/10 bg-[#222222] text-[#034361] shadow-xl transition-all duration-200 hover:bg-[#034361] hover:text-white active:scale-95"
                        >
                            <X size={48} strokeWidth={2.5} />
                        </button>

                    </div>

                    {/* =================================
                        CHAT WINDOW
                    ================================== */}

                    {chatOpen && (
                        <div className="absolute inset-0 z-20 flex items-center justify-center bg-black/80 p-3">

                            <section className="flex h-[min(650px,90vh)] w-full max-w-[420px] flex-col overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-2xl dark:border-white/10 dark:bg-[#102033]">

                                {/* CHAT HEADER */}

                                <header className="flex items-center justify-between bg-[#034361] p-4 text-white">

                                    <div className="flex items-center gap-3">

                                        <div className="rounded-full bg-white/15 p-2">
                                            <Headset size={22} />
                                        </div>

                                        <div>
                                            <h2 className="font-bold">
                                                Customer Support
                                            </h2>

                                            <p className="text-xs text-white/80">
                                                {conversation?.status === "Resolved"
                                                    ? "Conversation resolved"
                                                    : "Send us a message"}
                                            </p>
                                        </div>

                                    </div>

                                    <button
                                        type="button"
                                        onClick={() => setChatOpen(false)}
                                        aria-label="Back to live support"
                                        className="rounded-lg p-2 hover:bg-white/10"
                                    >
                                        <X size={23} />
                                    </button>

                                </header>

                                {/* MESSAGE DISPLAY */}

                                <div
                                    className="flex flex-1 flex-col gap-3 overflow-y-auto p-4"
                                    aria-live="polite"
                                >

                                    <p className="rounded-xl bg-gray-100 p-3 text-sm text-gray-700 dark:bg-white/5 dark:text-gray-200">
                                        Welcome! Tell us how we can help you.
                                    </p>

                                    {loading && (
                                        <p className="text-center text-sm text-gray-500">
                                            Loading your conversation...
                                        </p>
                                    )}

                                    {!loading &&
                                        messages.map((message) => {
                                            const mine =
                                                message.senderRole === "user";

                                            return (
                                                <div
                                                    key={message.id}
                                                    className={`flex w-full ${
                                                        mine
                                                            ? "justify-end"
                                                            : "justify-start"
                                                    }`}
                                                >

                                                    <div
                                                        className={`max-w-[85%] rounded-2xl px-3 py-2 ${
                                                            mine
                                                                ? "rounded-br-sm bg-[#034361] text-white"
                                                                : "rounded-bl-sm bg-gray-100 text-gray-900 dark:bg-white/10 dark:text-white"
                                                        }`}
                                                    >

                                                        <p className="whitespace-pre-wrap break-words text-sm">
                                                            {message.body}
                                                        </p>

                                                        <p className="mt-1 text-right text-[10px] opacity-70">
                                                            {formatTime(
                                                                message.createdAt
                                                            )}
                                                        </p>

                                                    </div>

                                                </div>
                                            );
                                        })}

                                    <div ref={endRef} />

                                </div>

                                {/* ERROR MESSAGE */}

                                {error && (
                                    <p
                                        role="alert"
                                        className="px-4 pb-2 text-sm text-red-600"
                                    >
                                        {error}
                                    </p>
                                )}

                                {/* MESSAGE INPUT */}

                                <form
                                    onSubmit={sendMessage}
                                    className="flex items-end gap-2 border-t border-gray-200 p-3 dark:border-white/10"
                                >

                                    <textarea
                                        value={draft}
                                        onChange={(event) =>
                                            setDraft(event.target.value)
                                        }
                                        placeholder="Type your message..."
                                        maxLength={5000}
                                        rows={1}
                                        disabled={
                                            loading ||
                                            sending ||
                                            !conversation ||
                                            conversation.status === "Resolved"
                                        }
                                        className="max-h-28 min-h-11 flex-1 resize-y rounded-xl border border-gray-200 bg-white px-3 py-3 text-sm text-gray-900 outline-none focus:border-[#034361] disabled:opacity-50 dark:border-white/10 dark:bg-[#0b1727] dark:text-white"
                                    />

                                    <button
                                        type="submit"
                                        disabled={
                                            loading ||
                                            sending ||
                                            !draft.trim() ||
                                            !conversation ||
                                            conversation.status === "Resolved"
                                        }
                                        aria-label="Send message"
                                        className="rounded-xl bg-[#034361] p-3 text-white hover:bg-[#02344b] disabled:cursor-not-allowed disabled:opacity-50"
                                    >
                                        <Send size={18} />
                                    </button>

                                </form>

                            </section>

                        </div>
                    )}

                </div>
            )}
        </>
    );
}
