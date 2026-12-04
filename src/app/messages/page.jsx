
"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

import {
  Search,
  MessageCircle,
  CheckCheck,
  ArrowRight,
  ShieldCheck,
  Users,
  Archive,
  CircleHelp,
  MoreVertical,
  X,
  Star,
  RefreshCw,
  AlertCircle,
  ArrowLeft,
} from "lucide-react";

import { useMessages } from "./MessageContext";

const tabs = [
  { id: "all", label: "All" },
  { id: "unread", label: "Unread" },
  { id: "unanswered", label: "Unanswered" },
  { id: "archived", label: "Archived" },
];

export default function MessagesPage() {
  const {
    conversations = [],
    loading = false,
    loadError = "",
    markAsRead,
    markAllAsRead,
    refreshConversations,
  } = useMessages();

  const [search, setSearch] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [showOptions, setShowOptions] = useState(false);
  const [notice, setNotice] = useState("");
  const [actionLoading, setActionLoading] = useState(false);

  const router = useRouter();

  const handleGoBack = () => {
    router.push("/");
  };

  const unreadCount = conversations.filter(
    (conversation) => conversation.unread && !conversation.archived
  ).length;

  const filteredConversations = useMemo(() => {
    const searchText = search.toLowerCase().trim();

    return conversations
      .filter((conversation) => {
        const name = conversation.name?.toLowerCase() ?? "";
        const role = conversation.role?.toLowerCase() ?? "";
        const property = conversation.property?.toLowerCase() ?? "";

        const lastMessage = (
          conversation.lastMessage ??
          conversation.messages?.at(-1)?.message ??
          conversation.message ??
          ""
        ).toLowerCase();

        const matchesSearch =
          name.includes(searchText) ||
          role.includes(searchText) ||
          property.includes(searchText) ||
          lastMessage.includes(searchText);

        let matchesTab;

        switch (activeTab) {
          case "unread":
            matchesTab =
              !conversation.archived && Boolean(conversation.unread);
            break;

          case "unanswered":
            matchesTab =
              !conversation.archived && !(conversation.answered ?? false);
            break;

          case "archived":
            matchesTab = Boolean(conversation.archived);
            break;

          default:
            matchesTab = !conversation.archived;
        }

        return matchesSearch && matchesTab;
      })
      .sort((a, b) => {
        const dateA = new Date(
          a.lastMessageAt || a.updatedAt || a.createdAt || 0
        ).getTime();

        const dateB = new Date(
          b.lastMessageAt || b.updatedAt || b.createdAt || 0
        ).getTime();

        return (
          (Number.isFinite(dateB) ? dateB : 0) -
          (Number.isFinite(dateA) ? dateA : 0)
        );
      });
  }, [conversations, search, activeTab]);

  const handleMarkAllAsRead = async () => {
    if (!markAllAsRead || actionLoading) return;

    setActionLoading(true);
    setNotice("");

    try {
      await markAllAsRead();
      setNotice("All conversations marked as read.");
      setShowOptions(false);
    } catch (error) {
      setNotice(error.message || "Unable to mark messages as read.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleRefresh = async () => {
    if (!refreshConversations || actionLoading) return;

    setActionLoading(true);
    setNotice("");

    try {
      await refreshConversations();
      setNotice("Conversations refreshed.");
      setShowOptions(false);
    } catch (error) {
      setNotice(error.message || "Unable to refresh conversations.");
    } finally {
      setActionLoading(false);
    }
  };

  const handleOpenConversation = async (conversation) => {
    if (!conversation.unread || conversation.archived || !markAsRead) {
      return;
    }

    try {
      await markAsRead(conversation.id);
    } catch (error) {
      setNotice(error.message || "Unable to update read status.");
    }
  };

  return (
    <main className="h-dvh w-full overflow-hidden bg-white pt-12 text-[#01163f] transition-colors duration-300 dark:bg-[#080f1c] dark:text-gray-100">
      <div className="flex h-full min-w-0">

        {/* CONVERSATIONS PANEL */}
        <section className="flex h-full w-full min-w-0 flex-col border-r border-[#dce5ea] bg-white transition-colors dark:border-gray-800 dark:bg-[#101a2b] md:w-[390px] md:shrink-0 xl:w-[440px]">

          {/* GO BACK */}
          <div className="shrink-0 px-4 pt-3">
            <button
              onClick={handleGoBack}
              className="inline-flex items-center gap-2 rounded-lg border border-gray-200 bg-white px-4 py-2.5 text-sm font-semibold text-gray-700 shadow-sm transition hover:bg-gray-50 hover:text-[#01163f] dark:border-gray-700 dark:bg-[#18263a] dark:text-gray-200 dark:hover:bg-gray-800 dark:hover:text-white"
            >
              <ArrowLeft size={18} />
              Go Back
            </button>
          </div>

          {/* HEADER */}
          <header className="shrink-0 border-b border-[#e6edf1] px-4 pb-4 pt-5 dark:border-gray-800 sm:px-5 sm:pb-5 sm:pt-6">
            <div className="flex items-start justify-between gap-3">
              <div className="min-w-0">
                <div className="flex items-center gap-2">
                  <h1 className="text-2xl font-bold tracking-tight text-[#01163f] dark:text-white sm:text-3xl">
                    Messages
                  </h1>

                  {unreadCount > 0 && (
                    <span className="flex h-6 min-w-6 items-center justify-center rounded-full bg-[#c9a227] px-2 text-xs font-bold text-[#01163f] sm:h-7 sm:min-w-7 sm:text-sm">
                      {unreadCount > 99 ? "99+" : unreadCount}
                    </span>
                  )}
                </div>

                <p className="mt-1 text-sm text-slate-500 dark:text-gray-400 sm:text-base">
                  Stay connected with property professionals
                </p>
              </div>

              {/* OPTIONS */}
              <div className="relative flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  aria-label="Help"
                  title="Help"
                  onClick={() =>
                    setNotice(
                      "Select a conversation to view messages. Use the search and filters to find conversations."
                    )
                  }
                  className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-[#01163f] dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
                >
                  <CircleHelp size={21} />
                </button>

                <button
                  type="button"
                  aria-label="More message options"
                  title="More options"
                  aria-expanded={showOptions}
                  onClick={() => setShowOptions((previous) => !previous)}
                  className="rounded-lg p-2 text-slate-500 transition hover:bg-slate-100 hover:text-[#01163f] dark:text-gray-400 dark:hover:bg-gray-800 dark:hover:text-white"
                >
                  <MoreVertical size={21} />
                </button>

                {showOptions && (
                  <div className="absolute right-0 top-11 z-40 w-56 rounded-xl border border-[#dce5ea] bg-white p-2 shadow-xl dark:border-gray-700 dark:bg-[#18263a] dark:shadow-black/30">
                    <button
                      type="button"
                      onClick={handleMarkAllAsRead}
                      disabled={actionLoading || unreadCount === 0}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-semibold text-gray-700 transition hover:bg-[#f3f6f8] disabled:cursor-not-allowed disabled:opacity-50 dark:text-gray-200 dark:hover:bg-gray-800"
                    >
                      <CheckCheck size={18} />
                      Mark all as read
                    </button>

                    <button
                      type="button"
                      onClick={handleRefresh}
                      disabled={actionLoading}
                      className="flex w-full items-center gap-3 rounded-lg px-3 py-3 text-left text-sm font-semibold text-gray-700 transition hover:bg-[#f3f6f8] disabled:opacity-50 dark:text-gray-200 dark:hover:bg-gray-800"
                    >
                      <RefreshCw
                        size={18}
                        className={actionLoading ? "animate-spin" : ""}
                      />
                      Refresh conversations
                    </button>
                  </div>
                )}
              </div>
            </div>

            {/* SEARCH */}
            <div className="relative mt-5">
              <Search
                size={20}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 dark:text-gray-500"
              />

              <input
                type="search"
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder="Search conversations"
                aria-label="Search conversations"
                className="h-12 w-full rounded-xl border border-[#dce5ea] bg-[#f8fafb] pl-11 pr-4 text-base text-[#01163f] outline-none transition placeholder:text-slate-400 focus:border-[#c9a227] focus:ring-2 focus:ring-[#c9a227]/20 dark:border-gray-700 dark:bg-[#18263a] dark:text-white dark:placeholder:text-gray-500 dark:focus:border-[#c9a227]"
              />
            </div>

            {/* FILTER TABS */}
            <div className="mt-4 flex gap-2 overflow-x-auto pb-1">
              {tabs.map((tab) => {
                const isActive = activeTab === tab.id;

                const tabCount =
                  tab.id === "unread"
                    ? unreadCount
                    : tab.id === "archived"
                      ? conversations.filter((item) => item.archived).length
                      : null;

                return (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setActiveTab(tab.id)}
                    className={`shrink-0 rounded-full px-3.5 py-2.5 text-sm font-semibold transition sm:px-4 ${
                      isActive
                        ? "bg-[#fff4cf] text-[#80650b] dark:bg-[#493b19] dark:text-[#f3ca54]"
                        : "bg-[#f3f6f8] text-slate-500 hover:bg-slate-200 dark:bg-[#18263a] dark:text-gray-400 dark:hover:bg-gray-700"
                    }`}
                  >
                    {tab.label}

                    {tabCount > 0 && (
                      <span className="ml-1.5">
                        {tabCount > 99 ? "99+" : tabCount}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>

            {/* MARK ALL AS READ */}
            {unreadCount > 0 && activeTab !== "archived" && (
              <button
                type="button"
                onClick={handleMarkAllAsRead}
                disabled={actionLoading}
                className="mt-4 inline-flex items-center gap-2 text-sm font-semibold text-[#034361] transition hover:text-[#c9a227] disabled:opacity-50 dark:text-[#65c4e5] dark:hover:text-[#c9a227]"
              >
                <CheckCheck size={17} />
                Mark all as read
              </button>
            )}
          </header>

          {/* CONVERSATION LIST */}
          <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
            {loading && conversations.length === 0 ? (
              <div className="flex min-h-[300px] flex-col items-center justify-center px-6 text-center">
                <RefreshCw
                  size={28}
                  className="animate-spin text-[#034361] dark:text-[#65c4e5]"
                />
                <p className="mt-4 text-sm font-semibold text-slate-500 dark:text-gray-400">
                  Loading your conversations...
                </p>
              </div>
            ) : loadError && conversations.length === 0 ? (
              <div className="flex min-h-[300px] flex-col items-center justify-center px-6 text-center">
                <AlertCircle size={32} className="text-red-500" />

                <h2 className="mt-4 text-lg font-bold text-[#01163f] dark:text-white">
                  Unable to load messages
                </h2>

                <p className="mt-2 text-sm leading-6 text-slate-500 dark:text-gray-400">
                  {loadError}
                </p>

                <button
                  type="button"
                  onClick={handleRefresh}
                  disabled={actionLoading}
                  className="mt-4 rounded-xl bg-[#01163f] px-4 py-2.5 text-sm font-bold text-white transition hover:bg-[#034361] disabled:opacity-50 dark:bg-[#034361] dark:hover:bg-[#075878]"
                >
                  Try again
                </button>
              </div>
            ) : filteredConversations.length > 0 ? (
              filteredConversations.map((conversation) => {
                const latestMessage =
                  conversation.lastMessage ??
                  conversation.messages?.at(-1)?.message ??
                  conversation.message ??
                  "No messages yet";

                return (
                  <Link
                    key={conversation.id}
                    href={`/messages/${encodeURIComponent(conversation.id)}`}
                    onClick={() => handleOpenConversation(conversation)}
                    className={`group relative flex gap-3 border-b border-[#edf1f4] px-4 py-4 transition hover:bg-[#f8fafb] dark:border-gray-800 dark:hover:bg-[#18263a] sm:gap-4 sm:px-5 sm:py-5 ${
                      conversation.unread
                        ? "bg-[#fffdf6] dark:bg-[#19263a]"
                        : "bg-white dark:bg-[#101a2b]"
                    }`}
                  >
                    {conversation.unread && (
                      <span className="absolute bottom-0 left-0 top-0 w-[3px] bg-[#c9a227]" />
                    )}

                    {/* AVATAR */}
                    <div className="relative shrink-0">
                      <div className="flex h-12 w-12 items-center justify-center overflow-hidden rounded-full bg-[#e8eff3] text-base font-bold text-[#034361] dark:bg-[#1c344b] dark:text-[#65c4e5] sm:h-14 sm:w-14 sm:text-lg">
                        {conversation.avatar ||
                          conversation.name?.charAt(0).toUpperCase() ||
                          "?"}
                      </div>

                      {conversation.unread && (
                        <span className="absolute -right-0.5 -top-0.5 h-3.5 w-3.5 rounded-full border-2 border-white bg-[#c9a227] dark:border-[#101a2b]" />
                      )}
                    </div>

                    {/* CONVERSATION DETAILS */}
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-1.5">
                          <h2
                            className={`truncate text-sm sm:text-base ${
                              conversation.unread
                                ? "font-bold text-[#01163f] dark:text-white"
                                : "font-semibold text-slate-700 dark:text-gray-200"
                            }`}
                          >
                            {conversation.name || "Unknown contact"}
                          </h2>

                          {conversation.verified && (
                            <ShieldCheck
                              size={16}
                              className="shrink-0 text-[#c9a227]"
                              aria-label="Verified contact"
                            />
                          )}

                          {conversation.favourite && (
                            <Star
                              size={14}
                              className="shrink-0 text-[#c9a227]"
                              fill="currentColor"
                              aria-label="Favourite conversation"
                            />
                          )}
                        </div>

                        <span
                          className={`shrink-0 text-[11px] sm:text-xs ${
                            conversation.unread
                              ? "font-semibold text-[#80650b] dark:text-[#f3ca54]"
                              : "text-slate-400 dark:text-gray-500"
                          }`}
                        >
                          {conversation.time || ""}
                        </span>
                      </div>

                      {/* ROLE AND PROPERTY */}
                      <div className="mt-1 flex min-w-0 items-center gap-1.5">
                        <p className="truncate text-xs text-slate-500 dark:text-gray-400 sm:text-sm">
                          {conversation.role || "Property contact"}
                        </p>

                        {conversation.property && (
                          <>
                            <span className="text-slate-300 dark:text-gray-600">
                              ·
                            </span>

                            <p className="truncate text-xs text-slate-500 dark:text-gray-400 sm:text-sm">
                              {conversation.property}
                            </p>
                          </>
                        )}
                      </div>

                      {/* LAST MESSAGE */}
                      <div className="mt-2 flex items-center justify-between gap-2">
                        <p
                          className={`min-w-0 flex-1 truncate text-sm sm:text-base ${
                            conversation.unread
                              ? "font-medium text-[#01163f] dark:text-gray-100"
                              : "text-slate-500 dark:text-gray-400"
                          }`}
                        >
                          {latestMessage}
                        </p>

                        {conversation.unread && (
                          <span className="shrink-0 rounded-full bg-[#fff4cf] px-2 py-1 text-[10px] font-bold text-[#80650b] dark:bg-[#493b19] dark:text-[#f3ca54] sm:px-2.5 sm:text-xs">
                            New
                          </span>
                        )}
                      </div>

                      {/* ARCHIVED */}
                      {conversation.archived && (
                        <span className="mt-2 inline-flex items-center gap-1 text-xs text-slate-400 dark:text-gray-500 sm:text-sm">
                          <Archive size={14} />
                          Archived
                        </span>
                      )}
                    </div>

                    <ArrowRight
                      size={18}
                      className="mt-4 hidden shrink-0 text-slate-300 opacity-0 transition group-hover:translate-x-0.5 group-hover:opacity-100 dark:text-gray-600 sm:block"
                    />
                  </Link>
                );
              })
            ) : (
              <div className="flex min-h-[300px] flex-col items-center justify-center px-6 text-center">
                <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-[#f3f6f8] text-[#034361] dark:bg-[#18263a] dark:text-[#65c4e5]">
                  {activeTab === "archived" ? (
                    <Archive size={28} />
                  ) : (
                    <MessageCircle size={28} />
                  )}
                </div>

                <h3 className="mt-4 text-lg font-bold text-[#01163f] dark:text-white">
                  {search
                    ? "No conversations found"
                    : activeTab === "unread"
                      ? "You're all caught up"
                      : activeTab === "unanswered"
                        ? "No unanswered conversations"
                        : activeTab === "archived"
                          ? "No archived conversations"
                          : "No messages yet"}
                </h3>

                <p className="mt-1 max-w-[280px] text-sm leading-6 text-slate-500 dark:text-gray-400">
                  {search
                    ? "Try another name, property, or message keyword."
                    : activeTab === "unread"
                      ? "New and unread conversations will appear here."
                      : activeTab === "unanswered"
                        ? "Conversations awaiting a reply will appear here."
                        : activeTab === "archived"
                          ? "Conversations you archive will appear here."
                          : "Your conversations with property professionals will appear here."}
                </p>

                {search && (
                  <button
                    type="button"
                    onClick={() => setSearch("")}
                    className="mt-4 text-sm font-semibold text-[#034361] transition hover:text-[#c9a227] dark:text-[#65c4e5]"
                  >
                    Clear search
                  </button>
                )}
              </div>
            )}
          </div>

          {/* FOOTER */}
          <footer className="flex shrink-0 items-center justify-between border-t border-[#e6edf1] px-4 py-4 dark:border-gray-800 sm:px-5">
            <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-gray-400 sm:text-sm">
              <Users size={17} />

              <span>
                {filteredConversations.length}{" "}
                {filteredConversations.length === 1
                  ? "conversation"
                  : "conversations"}
              </span>
            </div>

            <Link
              href="/contacts"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#034361] transition hover:text-[#c9a227] dark:text-[#65c4e5] sm:text-sm"
            >
              Find contacts
              <ArrowRight size={16} />
            </Link>
          </footer>
        </section>

        {/* DESKTOP EMPTY CHAT PANEL */}
        <section className="hidden min-w-0 flex-1 flex-col items-center justify-center bg-[#eef3f5] transition-colors dark:bg-[#080f1c] md:flex">
          <div className="flex h-20 w-20 items-center justify-center rounded-3xl bg-white text-[#034361] shadow-sm dark:bg-[#101a2b] dark:text-[#65c4e5]">
            <MessageCircle size={36} strokeWidth={1.5} />
          </div>

          <h2 className="mt-6 text-2xl font-bold text-[#01163f] dark:text-white">
            Your messages
          </h2>

          <p className="mt-2 max-w-md px-6 text-center text-base leading-7 text-slate-500 dark:text-gray-400">
            Select a conversation to continue chatting with property
            owners, agents, and other property professionals.
          </p>

          <div className="mt-6 flex items-center gap-2 rounded-full border border-[#dce5ea] bg-white px-4 py-3 text-sm text-slate-500 dark:border-gray-800 dark:bg-[#101a2b] dark:text-gray-400">
            <ShieldCheck size={17} className="text-[#c9a227]" />
            Your property conversations, all in one place
          </div>
        </section>
      </div>

      {/* STATUS NOTIFICATION */}
      {notice && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 z-[70] flex max-w-[90vw] -translate-x-1/2 items-start gap-2 rounded-xl bg-[#01163f] px-4 py-3 text-sm font-semibold text-white shadow-xl dark:border dark:border-gray-700 dark:bg-[#18263a]"
        >
          <span className="min-w-0 flex-1">{notice}</span>

          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Dismiss notification"
            className="shrink-0 rounded p-0.5 hover:bg-white/10"
          >
            <X size={16} />
          </button>
        </div>
      )}
    </main>
  );
}