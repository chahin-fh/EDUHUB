const jwt = require("jsonwebtoken");
const User = require("./models/User");

// Signalisation WebRTC + notifications temps réel.
// Chaque socket est authentifiée par JWT et ne rejoint QUE la salle de son
// propre utilisateur ; « from » vient du token, jamais du client.
module.exports = function registerSockets(io) {
  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      const { id } = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(id).select("isActive name username avatar");
      if (!user || user.isActive === false) throw new Error("inactive");
      socket.data.userId = user._id.toString();
      socket.data.name = user.name || user.username || "Utilisateur";
      socket.data.avatar = user.avatar;
      next();
    } catch {
      next(new Error("unauthorized"));
    }
  });

  io.on("connection", (socket) => {
    const from = socket.data.userId;
    socket.join(from);

    const relay = (event, buildPayload) => {
      socket.on(event, (data) => {
        if (!data || typeof data.to !== "string" || data.to === from) return;
        const [name, payload] = buildPayload(data);
        io.to(data.to).emit(name, payload);
      });
    };

    socket.on("call-user", (data) => {
      if (!data || typeof data.to !== "string" || data.to === from) return;
      // Personne connectée de l'autre côté : inutile de laisser sonner
      if (!io.sockets.adapter.rooms.get(data.to)?.size) {
        socket.emit("call-unavailable", { from: data.to });
        return;
      }
      io.to(data.to).emit("incoming-call", {
        signal: data.signalData,
        from,
        fromName: socket.data.name,
        fromAvatar: socket.data.avatar,
        isScreenShare: !!data.isScreenShare,
        isVideo: !!data.isVideo,
      });
    });

    relay("accept-call", (data) => [
      "call-accepted",
      { signal: data.signalData, from, isVideo: !!data.isVideo },
    ]);
    // Caméra ou partage d'écran activé / coupé pendant l'appel
    relay("call-media", (data) => ["call-media", { from, video: !!data.video }]);
    relay("end-call", () => ["call-ended", { from }]);
    relay("ice-candidate", (data) => [
      "ice-candidate",
      { candidate: data.candidate, from },
    ]);
    relay("call-declined", () => ["call-declined", { from }]);
    relay("call-busy", () => ["call-busy", { from }]);

    // Appel accepté ou refusé ici : les autres onglets cessent de sonner
    ["accept-call", "call-declined"].forEach((event) =>
      socket.on(event, () => socket.to(from).emit("call-handled"))
    );
  });
};
