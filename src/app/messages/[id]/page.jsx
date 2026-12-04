
"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  ArrowLeft,
  MoreVertical,
  Phone,
  Paperclip,
  Smile,
  Send,
  ShieldCheck,
  CheckCheck,
  Video,
  Search,
  MessageCircle,
  Star,
  Archive,
  CircleHelp,
  X,
  Check,
  UserRound,
  ArchiveRestore,
  BellOff,
  Info,
} from "lucide-react";
import { useMessages } from "../MessageContext";
import { useCalls } from "../../calls/CallContext";

const EMOJIS = [
  "😀", "😂", "😍", "🥰", "😊", "👍",
  "❤️", "🙏", "🎉", "😢", "🔥", "👏",
];

export default function IndividualMessagePage() {
  const params = useParams();
  const router = useRouter();
  const { startCall } = useCalls();
  const fileInputRef = useRef(null);
  const messageSearchRef = useRef(null);

  const {
    conversations,
    loading: conversationsLoading,
    loadConversation,
    markAsRead,
    markAsUnread,
    toggleFavourite,
    archiveConversation,
    unarchiveConversation,
    sendMessage: sendSharedMessage,
  } = useMessages();

  const conversationId = String(params.id ?? "");

  const [conversationLoading, setConversationLoading] = useState(true);
  const [conversationError, setConversationError] = useState("");

  const [message, setMessage] = useState("");
  const [sidebarSearch, setSidebarSearch] = useState("");
  const [sidebarFilter, setSidebarFilter] = useState("all");
  const [showChatMenu, setShowChatMenu] = useState(false);
  const [showSidebarMenu, setShowSidebarMenu] = useState(false);
  const [showEmojiPicker, setShowEmojiPicker] = useState(false);
  const [showInfoDialog, setShowInfoDialog] = useState("");
  const [showMessageSearch, setShowMessageSearch] = useState(false);
  const [messageSearch, setMessageSearch] = useState("");
  const [notice, setNotice] = useState("");
  const [selectedFile, setSelectedFile] = useState(null);
  const [sending, setSending] = useState(false);

  const conversation = useMemo(
    () => conversations.find((item) => String(item.id) === conversationId),
    [conversations, conversationId]
  );

  const messages = conversation?.messages ?? [];

  useEffect(() => {
    let cancelled = false;

    async function fetchConversation() {
      if (!conversationId || typeof loadConversation !== "function") {
        if (!cancelled) {
          setConversationError("Messaging is not configured correctly.");
          setConversationLoading(false);
        }
        return;
      }

      setConversationLoading(true);
      setConversationError("");

      try {
        await loadConversation(conversationId);
      } catch (error) {
        if (!cancelled) {
          setConversationError(
            error.message || "Unable to load this conversation."
          );
        }
      } finally {
        if (!cancelled) {
          setConversationLoading(false);
        }
      }
    }

    fetchConversation();

    return () => {
      cancelled = true;
    };
  }, [conversationId, loadConversation]);

  useEffect(() => {
    if (!conversation || conversation.archived) return;
    markAsRead(conversation.id);
  }, [conversation?.id, conversation?.archived, markAsRead]);

  useEffect(() => {
    if (!notice) return;

    const timeout = setTimeout(() => setNotice(""), 3000);
    return () => clearTimeout(timeout);
  }, [notice]);

  const filteredConversations = useMemo(() => {
    const query = sidebarSearch.toLowerCase().trim();

    return conversations.filter((item) => {
      if (sidebarFilter === "unread" && !item.unread) return false;
      if (sidebarFilter === "favourites" && !item.favourite) return false;
      if (sidebarFilter === "archived" && !item.archived) return false;
      if (sidebarFilter !== "archived" && item.archived) return false;

      if (!query) return true;

      return (
        item.name?.toLowerCase().includes(query) ||
        item.role?.toLowerCase().includes(query) ||
        item.property?.toLowerCase().includes(query) ||
        item.lastMessage?.toLowerCase().includes(query)
      );
    });
  }, [conversations, sidebarSearch, sidebarFilter]);

  const filteredMessages = useMemo(() => {
    const query = messageSearch.toLowerCase().trim();

    if (!query) return messages;

    return messages.filter((item) =>
      item.message?.toLowerCase().includes(query)
    );
  }, [messages, messageSearch]);

  const handleSendMessage = useCallback(async () => {
    const content = message.trim();

    if (!conversation || !content || sending) return;

    setSending(true);
    setNotice("");

    try {
      await sendSharedMessage(conversation.id, content);
      setMessage("");
      setSelectedFile(null);
      setShowEmojiPicker(false);
    } catch (error) {
      setNotice(error.message || "Unable to send your message.");
    } finally {
      setSending(false);
    }
  }, [conversation, message, sending, sendSharedMessage]);

  const handleKeyDown = (event) => {
    if (event.key === "Enter" && !event.shiftKey) {
      event.preventDefault();
      handleSendMessage();
    }
  };

  const handleFileSelection = (event) => {
    const file = event.target.files?.[0];

    if (!file) return;

    setSelectedFile(file);
    setMessage((previous) =>
      `${previous}${previous ? " " : ""}[Attachment: ${file.name}]`
    );
    setNotice(`Attached ${file.name} to your message.`);
    event.target.value = "";
  };

  const removeSelectedFile = () => {
    if (!selectedFile) return;

    setMessage((previous) =>
      previous.replace(`[Attachment: ${selectedFile.name}]`, "").trim()
    );

    setSelectedFile(null);
  };

  const insertEmoji = (emoji) => {
    setMessage((previous) => previous + emoji);
    setShowEmojiPicker(false);
  };

  const handleArchive = async () => {
    if (!conversation) return;

    try {
      if (conversation.archived) {
        await unarchiveConversation(conversation.id);
        setNotice("Conversation restored from archive.");
        setShowChatMenu(false);
        return;
      }

      await archiveConversation(conversation.id);
      setShowChatMenu(false);
      router.push("/messages");
    } catch (error) {
      setNotice(error.message || "Unable to update this conversation.");
    }
  };

  const handleMarkUnread = async () => {
    if (!conversation) return;

    try {
      await markAsUnread(conversation.id);
      setShowChatMenu(false);
      setNotice("Conversation marked as unread.");
    } catch (error) {
      setNotice(error.message || "Unable to mark conversation as unread.");
    }
  };

  const handleToggleFavourite = async () => {
    if (!conversation) return;

    const wasFavourite = conversation.favourite;

    try {
      await toggleFavourite(conversation.id);
      setShowChatMenu(false);
      setNotice(
        wasFavourite
          ? "Removed from favourites."
          : "Added to favourites."
      );
    } catch (error) {
      setNotice(error.message || "Unable to update favourites.");
    }
  };

  const openInfo = (type) => {
    setShowInfoDialog(type);
    setShowChatMenu(false);
    setShowSidebarMenu(false);
  };

  const toggleMessageSearch = () => {
    setShowMessageSearch((previous) => !previous);
    setMessageSearch("");
    setTimeout(() => messageSearchRef.current?.focus(), 0);
  };

  if (conversationLoading || (conversationsLoading && !conversation)) {
    return (
      <main className="flex h-dvh items-center justify-center bg-[#080f1c] px-4">
        <div className="text-center">
          <MessageCircle
            size={42}
            className="mx-auto animate-pulse text-[#65c4e5]"
          />
          <h1 className="mt-5 text-xl font-extrabold text-white">
            Loading conversation...
          </h1>
          <p className="mt-2 text-sm text-slate-400">
            Please wait while your messages load.
          </p>
        </div>
      </main>
    );
  }

  if (!conversation) {
    return (
      <main className="flex h-dvh items-center justify-center bg-[#080f1c] px-4">
        <div className="max-w-md text-center">
          <MessageCircle
            size={42}
            className="mx-auto text-[#65c4e5]"
          />

          <h1 className="mt-5 text-2xl font-extrabold text-white">
            {conversationError
              ? "Unable to load conversation"
              : "Conversation not found"}
          </h1>

          <p className="mt-3 text-sm leading-6 text-slate-400">
            {conversationError ||
              "This conversation is unavailable or you do not have permission to access it."}
          </p>

          <Link
            href="/messages"
            className="mt-6 inline-flex items-center gap-2 rounded-xl bg-[#65c4e5] px-5 py-3 font-bold text-[#080f1c] transition hover:bg-[#8bd5ed]"
          >
            <ArrowLeft size={20} />
            Back to messages
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="h-dvh w-full overflow-hidden bg-[#080f1c] pt-12 text-white">
      <div className="flex h-full min-h-0 w-full">

        {/* VERTICAL NAVIGATION */}
        <aside className="hidden w-16 shrink-0 flex-col items-center border-r border-white/10 bg-[#101a2b] md:flex">
          <Link
            href="/messages"
            aria-label="HomeBaze messages"
            title="HomeBaze messages"
            className="flex h-[72px] w-full items-center justify-center border-b border-white/10"
          >
            <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#65c4e5] text-[#080f1c]">
              <MessageCircle size={23} />
            </span>
          </Link>

          <div className="flex flex-1 flex-col items-center gap-2 pt-4">
            <Link
              href="/messages"
              aria-label="Messages"
              title="Messages"
              className="relative flex h-11 w-11 items-center justify-center rounded-xl bg-[#18263a] text-[#65c4e5]"
            >
              <MessageCircle size={23} />
              <span className="absolute -left-2 h-7 w-[3px] rounded-r-full bg-[#c9a227]" />
            </Link>

            <button
              type="button"
              onClick={() => setSidebarFilter("favourites")}
              aria-label="Show starred conversations"
              title="Starred conversations"
              className={`flex h-11 w-11 items-center justify-center rounded-xl transition ${
                sidebarFilter === "favourites"
                  ? "bg-[#c9a227]/15 text-[#c9a227]"
                  : "text-slate-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Star size={22} />
            </button>

            <button
              type="button"
              onClick={() => setSidebarFilter("archived")}
              aria-label="Show archived conversations"
              title="Archived conversations"
              className={`flex h-11 w-11 items-center justify-center rounded-xl transition ${
                sidebarFilter === "archived"
                  ? "bg-[#c9a227]/15 text-[#c9a227]"
                  : "text-slate-400 hover:bg-white/5 hover:text-white"
              }`}
            >
              <Archive size={22} />
            </button>
          </div>
        </aside>

        {/* CONVERSATION SIDEBAR */}
        <aside className="hidden min-h-0 w-[360px] shrink-0 flex-col overflow-hidden border-r border-white/10 bg-[#101a2b] md:flex xl:w-[410px]">
          <div className="shrink-0 border-b border-white/10 px-5 py-5">
            <div className="flex items-center justify-between">
              <div>
                <h1 className="text-2xl font-extrabold tracking-tight text-white">
                  Messages
                </h1>
                <p className="mt-1 text-base font-medium text-slate-400">
                  Stay connected
                </p>
              </div>

              <div className="flex items-center gap-1">
                <button
                  type="button"
                  onClick={() => openInfo("help")}
                  aria-label="Help"
                  title="Help"
                  className="flex h-10 w-10 items-center justify-center rounded-full text-slate-400 hover:bg-white/5 hover:text-white"
                >
                  <CircleHelp size={21} />
                </button>

                <div className="relative">
                  <button
                    type="button"
                    onClick={() =>
                      setShowSidebarMenu((previous) => !previous)
                    }
                    aria-label="More message options"
                    aria-expanded={showSidebarMenu}
                    title="More options"
                    className="flex h-10 w-10 items-center justify-center rounded-full text-slate-400 hover:bg-white/5 hover:text-white"
                  >
                    <MoreVertical size={22} />
                  </button>

                  {showSidebarMenu && (
                    <div className="absolute right-0 top-12 z-30 w-52 rounded-xl border border-white/10 bg-[#18263a] p-2 shadow-xl">
                      {[
                        ["all", "All conversations"],
                        ["unread", "Unread conversations"],
                        ["archived", "Archived conversations"],
                      ].map(([filter, label]) => (
                        <button
                          key={filter}
                          type="button"
                          onClick={() => {
                            setSidebarFilter(filter);
                            setShowSidebarMenu(false);
                          }}
                          className="w-full rounded-lg px-3 py-2.5 text-left text-sm font-semibold text-slate-200 hover:bg-white/5"
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="relative mt-5">
              <Search
                size={19}
                className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-500"
              />
              <input
                value={sidebarSearch}
                onChange={(event) => setSidebarSearch(event.target.value)}
                placeholder="Search conversations"
                aria-label="Search conversations"
                className="h-12 w-full rounded-xl border border-white/5 bg-[#18263a] pl-11 pr-4 text-base text-white outline-none placeholder:text-slate-500 focus:border-[#65c4e5]/50 focus:ring-2 focus:ring-[#65c4e5]/20 sm:text-lg"
              />
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              {[
                ["all", "All"],
                ["unread", "Unread"],
                ["favourites", "Favourites"],
                ["archived", "Archived"],
              ].map(([filter, label]) => (
                <button
                  key={filter}
                  type="button"
                  onClick={() => setSidebarFilter(filter)}
                  className={`rounded-full px-3.5 py-2 text-sm font-extrabold transition sm:text-base ${
                    sidebarFilter === filter
                      ? "bg-[#c9a227]/15 text-[#e3c45c]"
                      : "border border-white/10 text-slate-400 hover:bg-white/5 hover:text-white"
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className="min-h-0 flex-1 overflow-y-auto">
            {filteredConversations.length ? (
              filteredConversations.map((item) => (
                <Link
                  key={item.id}
                  href={`/messages/${encodeURIComponent(item.id)}`}
                  onClick={() => {
                    if (!item.archived) markAsRead(item.id);
                  }}
                  className={`relative flex gap-3 border-b border-white/5 px-5 py-4 transition ${
                    String(item.id) === conversationId
                      ? "bg-[#18263a]"
                      : item.unread
                        ? "bg-[#c9a227]/[0.04]"
                        : "bg-[#101a2b] hover:bg-[#18263a]"
                  }`}
                >
                  {String(item.id) === conversationId && (
                    <span className="absolute inset-y-0 left-0 w-[3px] bg-[#c9a227]" />
                  )}

                  <div className="relative flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-[#65c4e5] text-base font-extrabold text-[#080f1c] sm:h-14 sm:w-14 sm:text-lg">
                    {item.avatar || item.name?.charAt(0) || "U"}
                    {item.unread && (
                      <span className="absolute right-0 top-0 h-3.5 w-3.5 rounded-full border-2 border-[#101a2b] bg-[#c9a227]" />
                    )}
                  </div>

                  <div className="min-w-0 flex-1">
                    <div className="flex items-center justify-between gap-2">
                      <p className="truncate text-base font-bold text-white sm:text-lg">
                        {item.name}
                      </p>
                      <span className="shrink-0 text-xs text-slate-500 sm:text-sm">
                        {item.time}
                      </span>
                    </div>

                    <p className="mt-1 truncate text-sm font-bold text-[#65c4e5] sm:text-base">
                      {item.role}
                    </p>

                    <p className="mt-1 truncate text-sm text-slate-400 sm:text-base">
                      {item.lastMessage || "No messages yet"}
                    </p>

                    <div className="mt-1 flex gap-2 text-[#c9a227]">
                      {item.favourite && (
                        <Star size={14} fill="currentColor" />
                      )}
                      {item.archived && <Archive size={14} />}
                    </div>
                  </div>
                </Link>
              ))
            ) : (
              <div className="px-6 py-12 text-center">
                <MessageCircle
                  size={30}
                  className="mx-auto text-slate-500"
                />
                <p className="mt-3 text-sm font-bold text-slate-400">
                  No conversations found
                </p>
              </div>
            )}
          </div>
        </aside>

        {/* MAIN CHAT */}
        <section className="flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden bg-[#080f1c]">

          {/* HEADER */}
          <header className="flex min-h-[76px] shrink-0 items-center justify-between gap-2 border-b border-white/10 bg-[#101a2b] px-3 sm:px-6">
            <div className="flex min-w-0 items-center gap-2 sm:gap-3">
              <Link
                href="/messages"
                aria-label="Back to messages"
                title="Back to messages"
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-[#65c4e5] hover:bg-white/5 md:hidden"
              >
                <ArrowLeft size={23} />
              </Link>

              <Link
                href={`/profile/${conversation.personId ?? conversation.id}`}
                aria-label={`View ${conversation.name}'s profile`}
                className="group flex min-w-0 items-center gap-2 rounded-xl text-left transition hover:opacity-80 sm:gap-3"
              >
                <div className="relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#65c4e5] text-base font-extrabold text-[#080f1c] sm:h-14 sm:w-14 sm:text-lg">
                  {conversation.avatar || conversation.name?.charAt(0) || "U"}
                  <span className="absolute bottom-0 right-0 h-3.5 w-3.5 rounded-full border-2 border-[#101a2b] bg-[#c9a227]" />
                </div>

                <div className="min-w-0">
                  <h2 className="truncate text-base font-extrabold text-white group-hover:underline sm:text-xl">
                    {conversation.name}
                  </h2>
                  <p className="truncate text-xs font-medium text-slate-400 sm:text-base">
                    {conversation.role}
                  </p>
                </div>
              </Link>

              {conversation.verified && (
                <button
                  type="button"
                  onClick={() => openInfo("verified")}
                  aria-label="View verification details"
                  title="Verified account"
                  className="shrink-0 text-[#c9a227]"
                >
                  <ShieldCheck size={18} />
                </button>
              )}
            </div>

            <div className="flex shrink-0 items-center gap-0 sm:gap-1">
              <button
                type="button"
                onClick={() =>
                  startCall({
                    conversationId,
                    mode: "video",
                    name: conversation.name,
                    avatar: conversation.avatar,
                  })
                }
                aria-label="Start video call"
                title="Video call"
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 hover:bg-white/5 hover:text-white sm:h-11 sm:w-11"
              >
                <Video size={21} />
              </button>

              <button
                type="button"
                onClick={() =>
                  startCall({
                    conversationId,
                    mode: "audio",
                    name: conversation.name,
                    avatar: conversation.avatar,
                  })
                }
                aria-label="Start audio call"
                title="Audio call"
                className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 hover:bg-white/5 hover:text-white sm:h-11 sm:w-11"
              >
                <Phone size={21} />
              </button>

              <button
                type="button"
                onClick={toggleMessageSearch}
                aria-label="Search this conversation"
                title="Search messages"
                className={`hidden h-11 w-11 items-center justify-center rounded-full hover:bg-white/5 sm:flex ${
                  showMessageSearch
                    ? "bg-[#c9a227]/15 text-[#c9a227]"
                    : "text-slate-400"
                }`}
              >
                <Search size={21} />
              </button>

              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setShowChatMenu((previous) => !previous)
                  }
                  aria-label="More conversation actions"
                  aria-expanded={showChatMenu}
                  title="More options"
                  className="flex h-9 w-9 items-center justify-center rounded-full text-slate-400 hover:bg-white/5 hover:text-white sm:h-11 sm:w-11"
                >
                  <MoreVertical size={22} />
                </button>

                {showChatMenu && (
                  <div className="absolute right-0 top-12 z-40 w-60 rounded-xl border border-white/10 bg-[#18263a] p-2 shadow-xl">
                    <button
                      type="button"
                      onClick={handleToggleFavourite}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-semibold text-slate-200 hover:bg-white/5"
                    >
                      <Star
                        size={18}
                        className="text-[#c9a227]"
                        fill={
                          conversation.favourite ? "currentColor" : "none"
                        }
                      />
                      {conversation.favourite
                        ? "Remove from favourites"
                        : "Add to favourites"}
                    </button>

                    <button
                      type="button"
                      onClick={handleMarkUnread}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-semibold text-slate-200 hover:bg-white/5"
                    >
                      <BellOff size={18} />
                      Mark as unread
                    </button>

                    <button
                      type="button"
                      onClick={handleArchive}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-semibold text-slate-200 hover:bg-white/5"
                    >
                      {conversation.archived ? (
                        <ArchiveRestore size={18} />
                      ) : (
                        <Archive size={18} />
                      )}
                      {conversation.archived
                        ? "Restore conversation"
                        : "Archive conversation"}
                    </button>

                    <button
                      type="button"
                      onClick={() => openInfo("details")}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-semibold text-slate-200 hover:bg-white/5"
                    >
                      <Info size={18} />
                      Conversation details
                    </button>
                  </div>
                )}
              </div>
            </div>
          </header>

          {/* MESSAGE SEARCH */}
          {showMessageSearch && (
            <div className="flex shrink-0 items-center gap-2 border-b border-white/10 bg-[#101a2b] px-4 py-3">
              <Search size={19} className="shrink-0 text-slate-500" />
              <input
                ref={messageSearchRef}
                value={messageSearch}
                onChange={(event) => setMessageSearch(event.target.value)}
                placeholder="Find a message in this conversation..."
                aria-label="Find messages"
                className="min-w-0 flex-1 bg-transparent py-1 text-sm text-white outline-none placeholder:text-slate-500 sm:text-base"
              />
              <span className="shrink-0 text-xs text-slate-500">
                {filteredMessages.length} found
              </span>
              <button
                type="button"
                onClick={() => {
                  setShowMessageSearch(false);
                  setMessageSearch("");
                }}
                aria-label="Close message search"
                className="flex h-8 w-8 items-center justify-center rounded-full text-slate-400 hover:bg-white/5 hover:text-white"
              >
                <X size={18} />
              </button>
            </div>
          )}

          {/* MESSAGES */}
          <div
            className="min-h-0 flex-1 overflow-y-auto overscroll-contain bg-[#080f1c] px-4 py-5 sm:px-8 sm:py-6"
            style={{
              backgroundImage:
                "radial-gradient(circle at 20px 20px, rgba(101,196,229,0.035) 2px, transparent 2.5px)",
              backgroundSize: "80px 80px",
            }}
          >
            <div className="mx-auto max-w-5xl">
              <button
                type="button"
                onClick={() => openInfo("security")}
                className="mx-auto mb-6 flex items-center justify-center gap-2 rounded-lg border border-[#c9a227]/25 bg-[#c9a227]/10 px-4 py-2.5 shadow-sm transition hover:bg-[#c9a227]/15"
              >
                <ShieldCheck size={18} className="text-[#c9a227]" />
                <span className="text-xs font-bold text-[#e3c45c] sm:text-sm">
                  Secure HomeBaze conversation
                </span>
                <Info size={14} className="text-[#c9a227]" />
              </button>

              {filteredMessages.length ? (
                filteredMessages.map((item, index) => (
                  <div key={item.id}>
                    {(index === 0 ||
                      filteredMessages[index - 1]?.date !== item.date) && (
                      <div className="mb-5 flex justify-center">
                        <span className="rounded-lg border border-white/10 bg-[#18263a] px-4 py-2 text-xs font-bold text-slate-400 shadow-sm sm:text-sm">
                          {item.date}
                        </span>
                      </div>
                    )}

                    <div
                      className={`mb-3 flex ${
                        item.sender === "me"
                          ? "justify-end"
                          : "justify-start"
                      }`}
                    >
                      <div
                        className={`max-w-[92%] break-words px-3 py-3 shadow-sm sm:max-w-[75%] sm:px-5 sm:py-3.5 lg:max-w-[65%] ${
                          item.sender === "me"
                            ? "rounded-2xl rounded-br-[5px] bg-[#183c57] text-white"
                            : "rounded-2xl rounded-bl-[5px] border border-white/10 bg-[#18263a] text-slate-100"
                        }`}
                      >
                        <div className="flex items-end gap-3">
                          <p className="min-w-0 whitespace-pre-wrap break-words text-sm font-medium leading-6 sm:text-base sm:leading-7">
                            {item.message}
                          </p>

                          <div
                            className={`flex shrink-0 items-center gap-1 text-[10px] sm:text-xs ${
                              item.sender === "me"
                                ? "text-slate-300"
                                : "text-slate-500"
                            }`}
                          >
                            <span>{item.time}</span>
                            {item.sender === "me" && (
                              <CheckCheck
                                size={15}
                                className="text-[#c9a227]"
                                aria-label="Sent"
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-12 text-center">
                  <MessageCircle
                    size={30}
                    className="mx-auto text-slate-500"
                  />
                  <p className="mt-4 text-base font-bold text-white">
                    {messageSearch
                      ? "No matching messages"
                      : "Start a conversation"}
                  </p>
                  <p className="mt-2 text-sm text-slate-400">
                    {messageSearch
                      ? "Try searching for another word or phrase."
                      : "Send a message to begin chatting."}
                  </p>
                </div>
              )}
            </div>
          </div>

          {/* MESSAGE COMPOSER */}
          <div className="shrink-0 border-t border-white/10 bg-[#101a2b] px-2 py-3 sm:px-5 sm:py-4">
            <div className="relative mx-auto flex max-w-5xl items-center gap-1 sm:gap-3">
              <button
                type="button"
                onClick={() =>
                  setShowEmojiPicker((previous) => !previous)
                }
                aria-label="Choose an emoji"
                aria-expanded={showEmojiPicker}
                title="Emoji"
                className="hidden h-11 w-11 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-white/5 hover:text-[#65c4e5] sm:flex"
              >
                <Smile size={24} />
              </button>

              {showEmojiPicker && (
                <div className="absolute bottom-16 left-0 z-30 w-64 rounded-2xl border border-white/10 bg-[#18263a] p-3 shadow-xl">
                  <div className="mb-2 flex items-center justify-between">
                    <p className="text-sm font-extrabold text-white">
                      Choose an emoji
                    </p>
                    <button
                      type="button"
                      onClick={() => setShowEmojiPicker(false)}
                      aria-label="Close emoji picker"
                      className="rounded-full p-1 text-slate-400 hover:bg-white/5 hover:text-white"
                    >
                      <X size={16} />
                    </button>
                  </div>

                  <div className="grid grid-cols-6 gap-1">
                    {EMOJIS.map((emoji) => (
                      <button
                        key={emoji}
                        type="button"
                        onClick={() => insertEmoji(emoji)}
                        aria-label={`Insert ${emoji}`}
                        className="rounded-lg p-2 text-xl hover:bg-white/5"
                      >
                        {emoji}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex min-w-0 flex-1 items-center rounded-full border border-white/10 bg-[#18263a] px-1 shadow-sm sm:px-3">
                <input
                  ref={fileInputRef}
                  type="file"
                  className="hidden"
                  accept="image/*,.pdf,.doc,.docx,.txt"
                  onChange={handleFileSelection}
                />

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Attach a file"
                  title="Attach a file"
                  className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-white/5 hover:text-[#65c4e5] sm:h-11 sm:w-11"
                >
                  <Paperclip size={20} />
                </button>

                <input
                  type="text"
                  value={message}
                  onChange={(event) => setMessage(event.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder="Write a message..."
                  aria-label="Write a message"
                  className="h-11 min-w-0 flex-1 bg-transparent px-1 text-sm font-medium text-white outline-none placeholder:text-slate-500 sm:h-12 sm:px-2 sm:text-base"
                />

                {selectedFile && (
                  <button
                    type="button"
                    onClick={removeSelectedFile}
                    aria-label="Remove attachment"
                    title="Remove attachment"
                    className="mr-2 flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-white/5 hover:text-white"
                  >
                    <X size={16} />
                  </button>
                )}
              </div>

              <button
                type="button"
                onClick={handleSendMessage}
                disabled={!message.trim() || sending}
                aria-label="Send message"
                title="Send message"
                className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-[#65c4e5] text-[#080f1c] transition hover:bg-[#8bd5ed] disabled:cursor-not-allowed disabled:opacity-40 sm:h-12 sm:w-12"
              >
                <Send size={20} strokeWidth={2.5} />
              </button>
            </div>
          </div>
        </section>
      </div>

      {/* NOTIFICATION */}
      {notice && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-[70] flex max-w-[90vw] -translate-x-1/2 items-center gap-2 rounded-xl border border-white/10 bg-[#18263a] px-4 py-3 text-sm font-semibold text-white shadow-xl"
        >
          <Check size={17} className="shrink-0 text-[#c9a227]" />
          {notice}
        </div>
      )}

      {/* INFORMATION DIALOGS */}
      {showInfoDialog && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 px-4"
          onClick={() => setShowInfoDialog("")}
        >
          <div
            role="dialog"
            aria-modal="true"
            onClick={(event) => event.stopPropagation()}
            className="w-full max-w-md rounded-2xl border border-white/10 bg-[#101a2b] p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#18263a] text-[#65c4e5]">
                  {showInfoDialog === "help" ? (
                    <CircleHelp size={22} />
                  ) : showInfoDialog === "security" ? (
                    <ShieldCheck size={22} />
                  ) : showInfoDialog === "verified" ? (
                    <Check size={22} />
                  ) : showInfoDialog === "profile" ? (
                    <UserRound size={22} />
                  ) : (
                    <Info size={22} />
                  )}
                </div>

                <h2 className="text-xl font-extrabold text-white">
                  {showInfoDialog === "help"
                    ? "Message help"
                    : showInfoDialog === "security"
                      ? "Conversation security"
                      : showInfoDialog === "verified"
                        ? "Account verification"
                        : showInfoDialog === "profile"
                          ? "Your profile"
                          : "Conversation details"}
                </h2>
              </div>

              <button
                type="button"
                onClick={() => setShowInfoDialog("")}
                aria-label="Close information dialog"
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-slate-400 hover:bg-white/5 hover:text-white"
              >
                <X size={20} />
              </button>
            </div>

            <div className="mt-5 text-sm leading-7 text-slate-400">
              {showInfoDialog === "help" && (
                <p>
                  Select a conversation to open it. Use search to find
                  conversations or messages, the star to manage favourites,
                  and the options menu to mark a conversation unread or archive it.
                </p>
              )}

              {showInfoDialog === "security" && (
                <p>
                  This conversation is displayed inside HomeBaze. A security
                  badge does not by itself mean that end-to-end encryption or
                  any specific security protocol is enabled.
                </p>
              )}

              {showInfoDialog === "verified" && (
                <p>
                  A verification badge can be shown when your application
                  receives verified-account status from its backend.
                </p>
              )}

              {showInfoDialog === "details" && (
                <div className="space-y-2">
                  <p>
                    <strong className="text-white">Contact:</strong>{" "}
                    {conversation.name}
                  </p>
                  <p>
                    <strong className="text-white">Role:</strong>{" "}
                    {conversation.role || "Not specified"}
                  </p>
                  <p>
                    <strong className="text-white">Property:</strong>{" "}
                    {conversation.property || "Not specified"}
                  </p>
                  <p>
                    <strong className="text-white">Messages:</strong>{" "}
                    {messages.length}
                  </p>
                </div>
              )}

              {showInfoDialog === "profile" && (
                <p>
                  Your profile page should be connected to your HomeBaze
                  account details.
                </p>
              )}
            </div>

            <button
              type="button"
              onClick={() => setShowInfoDialog("")}
              className="mt-5 w-full rounded-xl bg-[#65c4e5] px-4 py-3 font-bold text-[#080f1c] hover:bg-[#8bd5ed]"
            >
              Got it
            </button>
          </div>
        </div>
      )}
    </main>
  );
}
