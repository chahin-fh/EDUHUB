const mongoose = require("mongoose");

// Échappe les caractères spéciaux d'une saisie utilisateur avant $regex
// (sinon « c++ » ou « ( » provoquent une erreur 500).
const escapeRegex = (value) =>
  String(value ?? "").replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

// Critère Mongo « contient », insensible à la casse
const contains = (value) => ({
  $regex: escapeRegex(String(value).trim().slice(0, 100)),
  $options: "i",
});

// Pagination bornée : jamais de NaN, de valeur négative ou de limite géante
const parsePagination = (query = {}, defaultLimit = 20, maxLimit = 100) => {
  const page = Math.max(parseInt(query.page, 10) || 1, 1);
  const limit = Math.min(
    Math.max(parseInt(query.limit, 10) || defaultLimit, 1),
    maxLimit
  );
  return { page, limit, skip: (page - 1) * limit };
};

const isObjectId = (value) =>
  typeof value === "string" && /^[0-9a-fA-F]{24}$/.test(value);

// À utiliser avec router.param(...) : 400 au lieu d'une CastError -> 500
const validateIdParam = (req, res, next, value) => {
  if (!isObjectId(value)) {
    return res
      .status(400)
      .json({ success: false, message: "Identifiant invalide" });
  }
  return next();
};

// Traduit les erreurs Mongoose courantes en réponse 4xx, sinon 500
const sendError = (res, error, fallbackMessage) => {
  if (error instanceof mongoose.Error.ValidationError) {
    const fields = Object.keys(error.errors).join(", ");
    return res.status(400).json({
      success: false,
      message: `Données invalides ou manquantes : ${fields}`,
    });
  }
  if (error instanceof mongoose.Error.CastError) {
    return res.status(400).json({
      success: false,
      message: `Valeur invalide pour le champ « ${error.path} »`,
    });
  }
  if (error?.code === 11000) {
    return res
      .status(409)
      .json({ success: false, message: "Cet élément existe déjà" });
  }
  return res.status(500).json({ success: false, message: fallbackMessage });
};

// « Développement C++ » -> « developpement-c-plus-plus »
const slugify = (text) =>
  String(text ?? "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/\+/g, " plus ")
    .replace(/#/g, " sharp ")
    .replace(/&/g, " et ")
    .replace(/[^\p{L}\p{N}]+/gu, "-")
    .replace(/(^-|-$)/g, "");

// Slug garanti unique dans la collection : suffixe -2, -3… si nécessaire
const uniqueSlug = async (Model, text, currentId) => {
  const base = slugify(text) || "element";
  let candidate = base;
  let suffix = 2;
  while (await Model.exists({ slug: candidate, _id: { $ne: currentId } })) {
    candidate = `${base}-${suffix++}`;
  }
  return candidate;
};

module.exports = {
  escapeRegex,
  contains,
  parsePagination,
  isObjectId,
  validateIdParam,
  sendError,
  slugify,
  uniqueSlug,
};
