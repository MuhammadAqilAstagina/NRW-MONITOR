const cookie = require('cookie');
const { user: userRepository } = require('../repositories');

function setupSocket(io) {
  io.use((socket, next) => {
    try {
      const rawCookie = socket.handshake.headers.cookie;
      if (!rawCookie) {
        // Allow anonymous connections for public view (MonitorPage /view)
        socket.user = null;
        socket.isAnonymous = true;
        return next();
      }

      const parsed = cookie.parse(rawCookie);
      const sessionId = parsed.sessionId;
      if (!sessionId) {
        socket.user = null;
        socket.isAnonymous = true;
        return next();
      }

      userRepository.findSessionByToken(sessionId)
        .then((session) => {
          if (!session || !session.user) {
            socket.user = null;
            socket.isAnonymous = true;
            return next();
          }
          if (!session.user.isActive) return next(new Error('Account is deactivated'));
          socket.user = {
            id: session.user.id,
            username: session.user.username,
            role: session.user.role,
            name: session.user.name,
          };
          socket.isAnonymous = false;
          next();
        })
        .catch(() => {
          socket.user = null;
          socket.isAnonymous = true;
          next();
        });
    } catch {
      socket.user = null;
      socket.isAnonymous = true;
      next();
    }
  });

  io.on("connection", (socket) => {
    console.log("Client connected:", socket.id, "(user:", socket.user?.username || "anonymous" + ")");

    socket.on("join:zone", (zoneId) => {
      if (zoneId) {
        socket.join("zone:" + zoneId);
      }
    });

    socket.on("leave:zone", (zoneId) => {
      if (zoneId) {
        socket.leave("zone:" + zoneId);
      }
    });

    socket.on("disconnect", () => {
      console.log("Client disconnected:", socket.id);
    });
  });
}

module.exports = { setupSocket };
