const helmet = require('helmet');
const rateLimit = require('express-rate-limit');
const cors = require('cors');

// Rate limiting
// NOTE: le chat-widget interroge /api/chat/conversations toutes les 10s (~90 req/15min),
// donc la limite globale doit être assez haute pour ne pas bloquer une utilisation normale.
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 600, // limite par IP (le chat-widget à lui seul consomme ~90/15min)
  standardHeaders: true,
  legacyHeaders: false,
  message: { message: 'Trop de requêtes, réessayez plus tard' }
});

// À appliquer uniquement aux actions sensibles (connexion, inscription, mots de
// passe). Seules les connexions échouées comptent dans loginLimiter.
const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  skipSuccessfulRequests: true,
  message: { message: 'Trop de tentatives, réessayez dans 15 minutes' }
});

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 10,
  message: { message: 'Trop de tentatives, réessayez dans 15 minutes' }
});

// Formulaire de contact public : évite l'envoi de spam par notre boîte mail
const contactLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 10,
  message: { success: false, message: "Trop de messages envoyés, réessayez dans une heure" }
});

// CORS configuration
const corsOptions = {
  // Plusieurs origines possibles, séparées par des virgules (sans / final)
  origin: (process.env.CORS_ORIGINS || process.env.FRONTEND_URL || 'http://localhost:3000')
    .split(',')
    .map((origin) => origin.trim().replace(/\/$/, ''))
    .filter(Boolean),
  credentials: true,
  optionsSuccessStatus: 200
};

module.exports = { helmet, limiter, loginLimiter, authLimiter, contactLimiter, corsOptions, cors };