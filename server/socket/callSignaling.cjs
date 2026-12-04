const { randomUUID } = require("crypto");
const pool = require("../db/pool.cjs");

function configureCallSignaling(io) {
  const activeCalls = new Map();
  const userCallIds = new Map();
  const startingUsers = new Set();

  function respond(callback, result) {
    if (typeof callback === "function") {
      callback(result);
    }
  }

  function finishCall(call, status, reason = "") {
    if (!call || !activeCalls.has(call.id)) return;

    if (call.timeout) clearTimeout(call.timeout);

    activeCalls.delete(call.id);

    if (userCallIds.get(call.callerId) === call.id) {
      userCallIds.delete(call.callerId);
    }

    if (userCallIds.get(call.recipientId) === call.id) {
      userCallIds.delete(call.recipientId);
    }

    const event = {
      callId: call.id,
      conversationId: call.conversationId,
      status,
      reason,
    };

    io.to(call.callerSocketId).emit("call:ended", event);
    io.to(call.recipientSocketId).emit("call:ended", event);
  }

  io.on("connection", (socket) => {
    const userId = String(socket.data.user.id);

    socket.on("call:start", async (payload = {}, callback) => {
      payload = payload && typeof payload === "object" && !Array.isArray(payload) ? payload : {};
      if (startingUsers.has(userId) || userCallIds.has(userId)) {
        return respond(callback, {
          ok: false,
          error: "You are already starting or participating in a call.",
        });
      }

      startingUsers.add(userId);

      let reservedRecipientId = "";
      try {
        const conversationId =
          typeof payload.conversationId === "string"
            ? payload.conversationId.trim()
            : "";

        const mode = payload.mode;

        if (!conversationId || !["audio", "video"].includes(mode)) {
          return respond(callback, {
            ok: false,
            error: "Invalid call request.",
          });
        }

        const result = await pool.query(
          `SELECT
             c."id",
             c."buyerId",
             c."contactId",
             caller."name" AS "callerName"
           FROM "UserConversation" c
           JOIN "User" caller ON caller."id" = $2
           JOIN "User" recipient
             ON recipient."id" = CASE
               WHEN c."buyerId" = $2 THEN c."contactId"
               ELSE c."buyerId"
             END
           WHERE c."id" = $1
             AND (c."buyerId" = $2 OR c."contactId" = $2)
             AND caller."isActive" = TRUE
             AND recipient."isActive" = TRUE
           LIMIT 1`,
          [conversationId, userId]
        );

        const conversation = result.rows[0];

        if (!conversation) {
          return respond(callback, {
            ok: false,
            error: "Conversation not found or unavailable.",
          });
        }

        const recipientId = String(
          conversation.buyerId === userId
            ? conversation.contactId
            : conversation.buyerId
        );

        if (
          startingUsers.has(recipientId) ||
          userCallIds.has(recipientId)
        ) {
          return respond(callback, {
            ok: false,
            error: "This person is already starting or participating in a call.",
          });
        }
        startingUsers.add(recipientId);
        reservedRecipientId = recipientId;


        const recipientSockets = await io
          .in(`user:${recipientId}`)
          .fetchSockets();

        if (!socket.connected) {
          return respond(callback, {
            ok: false,
            error: "Your connection was lost.",
          });
        }
        if (
          userCallIds.has(userId) ||
          userCallIds.has(recipientId)
        ) {
          return respond(callback, {
            ok: false,
            error: "One of the participants is already in another call.",
          });
        }

        const recipientSocket = recipientSockets.find(
          (candidate) =>
            candidate.connected &&
            io.sockets.sockets.has(candidate.id)
        );

        if (!recipientSocket) {
          return respond(callback, {
            ok: false,
            error: "This person is currently offline.",
          });
        }

        const callId = randomUUID();

        const call = {
          id: callId,
          conversationId,
          callerId: userId,
          recipientId,
          callerSocketId: socket.id,
          recipientSocketId: recipientSocket.id,
          mode,
          status: "ringing",
          timeout: null,
        };

        activeCalls.set(callId, call);
        userCallIds.set(userId, callId);
        userCallIds.set(recipientId, callId);

        call.timeout = setTimeout(() => {
          finishCall(call, "missed", "No answer.");
        }, 45000);

        io.to(recipientSocket.id).emit("call:incoming", {
          callId,
          conversationId,
          mode,
          caller: {
            id: userId,
            name: conversation.callerName || "TalPlace User",
          },
        });

        respond(callback, {
          ok: true,
          callId,
          status: "ringing",
        });
      } catch (error) {
        console.error("Call start failed:", error);

        respond(callback, {
          ok: false,
          error: "Unable to start the call.",
        });
      } finally {
        startingUsers.delete(userId);
        if (reservedRecipientId) {
          startingUsers.delete(reservedRecipientId);
        }
      }
    });

    socket.on("call:accept", (payload = {}, callback) => {
      payload = payload && typeof payload === "object" && !Array.isArray(payload) ? payload : {};
      const call = activeCalls.get(String(payload.callId || ""));

      if (
        !call ||
        call.recipientId !== userId ||
        call.recipientSocketId !== socket.id ||
        call.status !== "ringing"
      ) {
        return respond(callback, {
          ok: false,
          error: "This call is no longer available.",
        });
      }

      if (!io.sockets.sockets.has(call.callerSocketId)) {
        finishCall(call, "disconnected", "Caller disconnected.");
        return respond(callback, {
          ok: false,
          error: "The caller is no longer connected.",
        });
      }

      clearTimeout(call.timeout);
      call.timeout = null;
      call.status = "accepted";

      io.to(call.callerSocketId).emit("call:accepted", {
        callId: call.id,
        conversationId: call.conversationId,
        mode: call.mode,
      });

      respond(callback, { ok: true });
    });

    socket.on("call:decline", (payload = {}, callback) => {
      payload = payload && typeof payload === "object" && !Array.isArray(payload) ? payload : {};
      const call = activeCalls.get(String(payload.callId || ""));

      if (
        !call ||
        call.recipientId !== userId ||
        call.recipientSocketId !== socket.id ||
        call.status !== "ringing"
      ) {
        return respond(callback, {
          ok: false,
          error: "Call not found.",
        });
      }

      finishCall(call, "declined", "Call declined.");
      respond(callback, { ok: true });
    });

    socket.on("call:end", (payload = {}, callback) => {
      payload = payload && typeof payload === "object" && !Array.isArray(payload) ? payload : {};
      const call = activeCalls.get(String(payload.callId || ""));

      const isCaller =
        call &&
        call.callerId === userId &&
        call.callerSocketId === socket.id;

      const isRecipient =
        call &&
        call.recipientId === userId &&
        call.recipientSocketId === socket.id;

      if (!call || (!isCaller && !isRecipient)) {
        return respond(callback, {
          ok: false,
          error: "Call not found.",
        });
      }

      finishCall(call, "ended", "Call ended.");
      respond(callback, { ok: true });
    });

    function relaySignal(eventName, payload = {}, callback) {
      payload = payload && typeof payload === "object" && !Array.isArray(payload) ? payload : {};
      const call = activeCalls.get(String(payload.callId || ""));

      if (!call || call.status !== "accepted") {
        return respond(callback, {
          ok: false,
          error: "Call signaling is not authorized.",
        });
      }

      const isCaller =
        call.callerId === userId &&
        call.callerSocketId === socket.id;

      const isRecipient =
        call.recipientId === userId &&
        call.recipientSocketId === socket.id;

      if (!isCaller && !isRecipient) {
        return respond(callback, {
          ok: false,
          error: "This browser is not a participant in the call.",
        });
      }

      if (
        !payload.data ||
        typeof payload.data !== "object" ||
        Array.isArray(payload.data)
      ) {
        return respond(callback, {
          ok: false,
          error: "Invalid signaling data.",
        });
      }

      const serialized = JSON.stringify(payload.data);

      if (serialized.length > 65536) {
        return respond(callback, {
          ok: false,
          error: "Signaling data is too large.",
        });
      }

      const targetSocketId = isCaller
        ? call.recipientSocketId
        : call.callerSocketId;

      if (!io.sockets.sockets.has(targetSocketId)) {
        finishCall(call, "disconnected", "Connection lost.");
        return respond(callback, {
          ok: false,
          error: "The other participant disconnected.",
        });
      }

      io.to(targetSocketId).emit(eventName, {
        callId: call.id,
        data: payload.data,
      });

      respond(callback, { ok: true });
    }

    socket.on("call:offer", (payload, callback) => {
      relaySignal("call:offer", payload, callback);
    });

    socket.on("call:answer", (payload, callback) => {
      relaySignal("call:answer", payload, callback);
    });

    socket.on("call:ice-candidate", (payload, callback) => {
      relaySignal("call:ice-candidate", payload, callback);
    });

    socket.on("disconnect", () => {
      const callId = userCallIds.get(userId);
      const call = callId ? activeCalls.get(callId) : null;

      if (
        call &&
        (
          call.callerSocketId === socket.id ||
          call.recipientSocketId === socket.id
        )
      ) {
        finishCall(call, "disconnected", "Connection lost.");
      }
    });
  });

  return io;
}

module.exports = configureCallSignaling;


