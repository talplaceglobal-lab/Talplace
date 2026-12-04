
const { Server } = require("socket.io");
const pool = require("../db/pool.cjs");
const configureCallSignaling = require("./callSignaling.cjs");

/**
 * Pass the existing Express session middleware into this function.
 * That middleware must be the same one used by Express routes.
 */
function configureSupportSocket(httpServer, sessionMiddleware) {
  const io = new Server(httpServer, {
    cors: {
      origin: [
      (process.env.FRONTEND_URL || "http://localhost:3000").replace(/\/+$/, ""),
      "http://localhost:3000",
      "http://127.0.0.1:3000",
    ],
      credentials: true,
    },
  });

  // Share the existing Express session with Socket.IO.
  io.engine.use(sessionMiddleware);

  io.use(async (socket, next) => {
    try {
      const userId = socket.request.session?.user?.id;

      if (!userId) {
        return next(new Error("Authentication required"));
      }

      const result = await pool.query(
        `SELECT "id", "role", "isActive"
         FROM "User"
         WHERE "id" = $1
         LIMIT 1`,
        [userId]
      );

      const user = result.rows[0];

      if (!user || !user.isActive) {
        return next(new Error("Account is inactive or unavailable"));
      }

      socket.data.user = {
        id: user.id,
        role: user.role,
      };

      next();
    } catch (error) {
      console.error("Support socket authentication failed:", error);
      next(new Error("Unable to authenticate connection"));
    }
  });

  // Register direct-message calling handlers once on the Socket.IO server.
  configureCallSignaling(io);

  io.on("connection", (socket) => {
    const { id, role } = socket.data.user;

    // Each authenticated user gets a private notification room.
    socket.join(`user:${id}`);


    // Only active, authenticated admins can receive admin-wide events.
    if (role === "ADMIN") {
      socket.join("support:admins");
    }

    // A client cannot join a conversation merely by knowing its ID.
    socket.on("support:join", async (conversationId, callback) => {
      try {
        if (typeof conversationId !== "string" || !conversationId) {
          return callback?.({
            ok: false,
            error: "Invalid conversation",
          });
        }

        const result = await pool.query(
          `SELECT "id", "userId"
           FROM "SupportConversation"
           WHERE "id" = $1
           LIMIT 1`,
          [conversationId]
        );

        const conversation = result.rows[0];

        if (!conversation) {
          return callback?.({
            ok: false,
            error: "Conversation not found",
          });
        }

        const isOwner = conversation.userId === id;
        const isAdmin = role === "ADMIN";

        if (!isOwner && !isAdmin) {
          return callback?.({
            ok: false,
            error: "You cannot access this conversation",
          });
        }

        socket.join(`conversation:${conversationId}`);

        callback?.({ ok: true });
      } catch (error) {
        console.error("Support room join failed:", error);
        callback?.({
          ok: false,
          error: "Unable to join conversation",
        });
      }
    });

    socket.on("disconnect", () => {
      // Socket.IO automatically removes the socket from its rooms.
    });
  });

  return io;
}

module.exports = configureSupportSocket;
