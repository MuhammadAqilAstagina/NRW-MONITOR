function setupSocket(io) {
  io.on("connection", (socket) => {
    console.log("Client connected:", socket.id);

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
