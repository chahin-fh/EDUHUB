// Supprime les clés commençant par « $ » ou contenant un point dans les données
// reçues, pour empêcher l'injection d'opérateurs MongoDB ({ "$ne": null }…).
const clean = (value, depth = 0) => {
  if (!value || typeof value !== "object" || depth > 20) return value;
  if (Array.isArray(value)) {
    value.forEach((item) => clean(item, depth + 1));
    return value;
  }
  for (const key of Object.keys(value)) {
    if (key.startsWith("$") || key.includes(".")) delete value[key];
    else clean(value[key], depth + 1);
  }
  return value;
};

const sanitizeInput = (req, res, next) => {
  clean(req.body);
  clean(req.query);
  // Les filtres d'URL sont tous des chaînes : on écarte ?search[a]=b et ?q=1&q=2
  for (const key of Object.keys(req.query || {})) {
    if (typeof req.query[key] !== "string") delete req.query[key];
  }
  next();
};

module.exports = sanitizeInput;
module.exports.clean = clean;
