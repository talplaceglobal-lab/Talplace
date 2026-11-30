
"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";

const MessageContext = createContext(null);

const API_URL = (
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:5000"
).replace(/\/+$/, "");

async function requestJson(path, options = {}) {
  const response = await fetch(`${API_URL}/api${path}`, {
    credentials: "include",
    cache: "no-store",
    ...options,
    headers: {
      Accept: "application/json",
      ...(options.body ? { "Content-Type": "application/json" } : {}),
      ...options.headers,
    },
  });

  const data = await response.json().catch(() => ({}));

  if (!response.ok || data.success === false) {
    throw new Error(data.message || "The messaging request failed.");
  }

  return data;
}

function normalizeConversation(item) {
  return {
    ...item,
    id: String(item.id),
    personId: item.personId ? String(item.personId) : null,
    propertyId: item.propertyId ? String(item.propertyId) : null,
    name: item.name || "TalPlace User",
    role: item.role || "TalPlace User",
    avatar: item.avatar || "U",
    property: item.property || "General conversation",
    unread: Boolean(item.unread),
    unreadCount: Number(item.unreadCount || 0),
    archived: Boolean(item.archived),
    favourite: Boolean(item.favourite),
    messages: Array.isArray(item.messages) ? item.messages : [],
  };
}

export function MessageProvider({ children }) {
  const [conversations, setConversations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");

  const refreshConversations = useCallback(async () => {
    try {
      setLoadError("");

      const data = await requestJson("/messages");

      setConversations(
        (data.conversations || []).map(normalizeConversation)
      );

      return data.conversations || [];
    } catch (error) {
      setLoadError(error.message || "Unable to load messages.");
      throw error;
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    async function loadInbox() {
      try {
        const data = await requestJson("/messages");

        if (active) {
          setConversations(
            (data.conversations || []).map(normalizeConversation)
          );
          setLoadError("");
        }
      } catch (error) {
        if (active) {
          setLoadError(error.message || "Unable to load messages.");
        }
      } finally {
        if (active) setLoading(false);
      }
    }

    loadInbox();

    return () => {
      active = false;
    };
  }, []);

  const loadConversation = useCallback(async (id) => {
    const data = await requestJson(
      `/messages/${encodeURIComponent(String(id))}`
    );

    const conversation = normalizeConversation(data.conversation);

    setConversations((previous) => {
      const exists = previous.some(
        (item) => String(item.id) === String(conversation.id)
      );

      if (!exists) return [conversation, ...previous];

      return previous.map((item) =>
        String(item.id) === String(conversation.id)
          ? { ...item, ...conversation }
          : item
      );
    });

    return conversation;
  }, []);

  const markAsRead = useCallback(async (id) => {
    const key = String(id);

    setConversations((previous) =>
      previous.map((item) =>
        String(item.id) === key
          ? { ...item, unread: false, unreadCount: 0 }
          : item
      )
    );

    try {
      await requestJson(`/messages/${encodeURIComponent(key)}/read`, {
        method: "PATCH",
      });
    } catch (error) {
      console.error("Unable to mark conversation as read:", error);
    }
  }, []);

  const markAsUnread = useCallback(async (id) => {
    const key = String(id);

    /*
     * Unread is calculated from messages the current user has not read.
     * This endpoint marks the conversation as unread only in the UI is not
     * persisted by the current backend. The inbox refresh recalculates it.
     */
    setConversations((previous) =>
      previous.map((item) =>
        String(item.id) === key
          ? { ...item, unread: true, unreadCount: Math.max(1, item.unreadCount) }
          : item
      )
    );
  }, []);

  const markAllAsRead = useCallback(async () => {
    const unreadIds = conversations
      .filter((item) => item.unread)
      .map((item) => item.id);

    setConversations((previous) =>
      previous.map((item) => ({
        ...item,
        unread: false,
        unreadCount: 0,
      }))
    );

    await Promise.allSettled(
      unreadIds.map((id) =>
        requestJson(`/messages/${encodeURIComponent(id)}/read`, {
          method: "PATCH",
        })
      )
    );
  }, [conversations]);

  const updateConversationState = useCallback(
    async (id, changes) => {
      const key = String(id);

      setConversations((previous) =>
        previous.map((item) =>
          String(item.id) === key ? { ...item, ...changes } : item
        )
      );

      try {
        await requestJson(
          `/messages/${encodeURIComponent(key)}/state`,
          {
            method: "PATCH",
            body: JSON.stringify(changes),
          }
        );
      } catch (error) {
        console.error("Unable to update conversation:", error);
        await refreshConversations().catch(() => {});
        throw error;
      }
    },
    [refreshConversations]
  );

  const toggleFavourite = useCallback(
    async (id) => {
      const conversation = conversations.find(
        (item) => String(item.id) === String(id)
      );

      if (!conversation) return;

      await updateConversationState(id, {
        favourite: !conversation.favourite,
      });
    },
    [conversations, updateConversationState]
  );

  const archiveConversation = useCallback(
    (id) => updateConversationState(id, { archived: true }),
    [updateConversationState]
  );

  const unarchiveConversation = useCallback(
    (id) => updateConversationState(id, { archived: false }),
    [updateConversationState]
  );

  const sendMessage = useCallback(async (id, text) => {
    const content = String(text || "").trim();

    if (!content) return null;

    const data = await requestJson(
      `/messages/${encodeURIComponent(String(id))}/messages`,
      {
        method: "POST",
        body: JSON.stringify({ content }),
      }
    );

    const sentMessage = data.message;

    setConversations((previous) =>
      previous.map((item) =>
        String(item.id) === String(id)
          ? {
              ...item,
              messages: [...(item.messages || []), sentMessage],
              lastMessage: sentMessage.message,
              time: sentMessage.time,
              lastMessageAt: sentMessage.createdAt,
              unread: false,
              unreadCount: 0,
              archived: false,
            }
          : item
      )
    );

    return sentMessage;
  }, []);

  const value = useMemo(
    () => ({
      conversations,
      loading,
      loadError,
      refreshConversations,
      loadConversation,
      markAsRead,
      markAsUnread,
      markAllAsRead,
      toggleFavourite,
      archiveConversation,
      unarchiveConversation,
      sendMessage,
    }),
    [
      conversations,
      loading,
      loadError,
      refreshConversations,
      loadConversation,
      markAsRead,
      markAsUnread,
      markAllAsRead,
      toggleFavourite,
      archiveConversation,
      unarchiveConversation,
      sendMessage,
    ]
  );

  return (
    <MessageContext.Provider value={value}>
      {children}
    </MessageContext.Provider>
  );
}

export function useMessages() {
  const context = useContext(MessageContext);

  if (!context) {
    throw new Error("useMessages must be used inside MessageProvider.");
  }

  return context;
}
