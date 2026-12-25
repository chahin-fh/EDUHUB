const jwt = require("jsonwebtoken");
const User = require("../models/User");

// Route publique qui s'enrichit si un token valide est fourni.
// Un token absent ou invalide n'est jamais bloquant.
module.exports = async (req, res, next) => {
  const [scheme, token] = (req.headers.authorization || "").split(" ");
  if (scheme === "Bearer" && token) {
    try {
      const { id } = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(id);
      if (user && user.isActive !== false) req.user = user;
    } catch {
      // visiteur anonyme
    }
  }
  next();
};
