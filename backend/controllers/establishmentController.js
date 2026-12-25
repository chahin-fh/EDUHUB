const Establishment = require("../models/Establishment");
const {
  contains,
  parsePagination,
  sendError,
} = require("../utils/helpers");

// Champs modifiables par un admin (la note et les avis sont calculés)
const EDITABLE_FIELDS = [
  "name", "type", "address", "contact", "description", "logo", "images",
  "programs", "facilities", "accreditation", "socialMedia",
  "isActive", "isVerified", "featured",
];
const pickEditable = (body = {}) =>
  Object.fromEntries(
    EDITABLE_FIELDS.filter((key) => body[key] !== undefined).map((key) => [
      key,
      body[key],
    ])
  );

// @desc    Get all establishments
// @route   GET /api/establishments
// @access  Public
exports.getEstablishments = async (req, res) => {
  try {
    const { page, limit, skip } = parsePagination(req.query, 10);

    const query = { isActive: true };

    // Search functionality
    if (req.query.search) {
      // Recherche partielle (« univ » trouve « Université »)
      query.$or = ["name", "description", "address.city"].map((field) => ({
        [field]: contains(req.query.search),
      }));
    }

    // Filter by type
    if (req.query.type) {
      query.type = req.query.type;
    }

    // Filter by city
    if (req.query.city) {
      query["address.city"] = contains(req.query.city);
    }

    const establishments = await Establishment.find(query)
      .sort({ featured: -1, rating: -1, createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("reviews.user", "username avatar");

    const total = await Establishment.countDocuments(query);

    res.status(200).json({
      establishments,
      pagination: {
        page,
        limit,
        total,
        pages: Math.ceil(total / limit),
      },
    });
  } catch (error) {
    console.error("Get establishments error:", error);
    sendError(res, error, "Erreur serveur");
  }
};

// @desc    Get single establishment
// @route   GET /api/establishments/:id
// @access  Public
exports.getEstablishment = async (req, res) => {
  try {
    const establishment = await Establishment.findById(req.params.id).populate(
      "reviews.user",
      "username avatar"
    );

    if (!establishment) {
      return res.status(404).json({ message: "Établissement introuvable" });
    }

    if (!establishment.isActive) {
      return res.status(404).json({ message: "Établissement introuvable" });
    }

    res.status(200).json(establishment);
  } catch (error) {
    console.error("Get establishment error:", error);
    sendError(res, error, "Erreur serveur");
  }
};

// @desc    Create new establishment
// @route   POST /api/establishments
// @access  Private/Admin
exports.createEstablishment = async (req, res) => {
  try {
    const establishmentData = pickEditable(req.body);

    if (!establishmentData.name || !establishmentData.type) {
      return res
        .status(400)
        .json({ message: "Le nom et le type sont obligatoires" });
    }

    // Check if establishment with same name already exists
    const existingEstablishment = await Establishment.findOne({
      name: establishmentData.name,
      "address.city": establishmentData.address?.city,
    });

    if (existingEstablishment) {
      return res.status(400).json({
        message: "Un établissement de ce nom existe déjà dans cette ville",
      });
    }

    const establishment = await Establishment.create(establishmentData);

    res.status(201).json({
      message: "Établissement ajouté",
      establishment,
    });
  } catch (error) {
    console.error("Create establishment error:", error);
    sendError(res, error, "Erreur serveur");
  }
};

// @desc    Update establishment
// @route   PUT /api/establishments/:id
// @access  Private/Admin
exports.updateEstablishment = async (req, res) => {
  try {
    const establishment = await Establishment.findById(req.params.id);

    if (!establishment) {
      return res.status(404).json({ message: "Établissement introuvable" });
    }

    const updatedEstablishment = await Establishment.findByIdAndUpdate(
      req.params.id,
      pickEditable(req.body),
      { new: true, runValidators: true }
    );

    res.status(200).json({
      message: "Établissement modifié",
      establishment: updatedEstablishment,
    });
  } catch (error) {
    console.error("Update establishment error:", error);
    sendError(res, error, "Erreur serveur");
  }
};

// @desc    Delete establishment
// @route   DELETE /api/establishments/:id
// @access  Private/Admin
exports.deleteEstablishment = async (req, res) => {
  try {
    const establishment = await Establishment.findById(req.params.id);

    if (!establishment) {
      return res.status(404).json({ message: "Établissement introuvable" });
    }

    // Soft delete - set isActive to false
    await Establishment.findByIdAndUpdate(req.params.id, { isActive: false });

    res.status(200).json({
      message: "Établissement supprimé",
    });
  } catch (error) {
    console.error("Delete establishment error:", error);
    sendError(res, error, "Erreur serveur");
  }
};

// @desc    Add review to establishment
// @route   POST /api/establishments/:id/reviews
// @access  Private
exports.addReview = async (req, res) => {
  try {
    const { rating, comment } = req.body;
    const userId = req.user._id;

    if (!rating || !comment) {
      return res.status(400).json({
        message: "La note et le commentaire sont obligatoires",
      });
    }

    if (!Number.isInteger(rating) || rating < 1 || rating > 5) {
      return res.status(400).json({
        message: "La note doit être un entier entre 1 et 5",
      });
    }

    const establishment = await Establishment.findById(req.params.id);

    if (!establishment) {
      return res.status(404).json({ message: "Établissement introuvable" });
    }

    // Check if user already reviewed
    const existingReview = establishment.reviews.find(
      (review) => review.user?.toString() === userId.toString()
    );

    if (existingReview) {
      return res.status(400).json({
        message: "Vous avez déjà noté cet établissement",
      });
    }

    // Add new review
    establishment.reviews.push({
      user: userId,
      rating,
      comment,
    });

    // Update overall rating
    const totalRating = establishment.reviews.reduce(
      (acc, review) => acc + review.rating,
      0
    );
    establishment.rating = totalRating / establishment.reviews.length;

    await establishment.save();

    res.status(201).json({
      message: "Avis ajouté",
      establishment,
    });
  } catch (error) {
    console.error("Add review error:", error);
    sendError(res, error, "Erreur serveur");
  }
};

// @desc    Upload establishment images
// @route   POST /api/establishments/:id/images
// @access  Private/Admin
exports.uploadImages = async (req, res) => {
  try {
    const establishment = await Establishment.findById(req.params.id);

    if (!establishment) {
      return res.status(404).json({ message: "Établissement introuvable" });
    }

    if (!req.files || req.files.length === 0) {
      return res.status(400).json({ message: "Aucune image reçue" });
    }

    const imageUrls = req.files.map((file) => file.path);

    // Add images to establishment
    establishment.images.push(...imageUrls);
    await establishment.save();

    res.status(200).json({
      message: "Images ajoutées",
      images: imageUrls,
    });
  } catch (error) {
    console.error("Upload images error:", error);
    sendError(res, error, "Erreur serveur");
  }
};

// @desc    Get establishment statistics
// @route   GET /api/establishments/stats
// @access  Private/Admin
exports.getEstablishmentStats = async (req, res) => {
  try {
    const total = await Establishment.countDocuments({ isActive: true });
    const byType = await Establishment.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: "$type", count: { $sum: 1 } } },
    ]);
    const featured = await Establishment.countDocuments({
      featured: true,
      isActive: true,
    });
    const verified = await Establishment.countDocuments({
      isVerified: true,
      isActive: true,
    });
    const averageRating = await Establishment.aggregate([
      { $match: { isActive: true } },
      { $group: { _id: null, avgRating: { $avg: "$rating" } } },
    ]);

    res.status(200).json({
      total,
      byType,
      featured,
      verified,
      averageRating: averageRating[0]?.avgRating || 0,
    });
  } catch (error) {
    console.error("Get establishment stats error:", error);
    sendError(res, error, "Erreur serveur");
  }
};
