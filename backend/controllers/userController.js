const User = require("../models/User");
const {
  generateVerificationToken,
  createTransporter,
} = require("./authController");
const { verificationEmail } = require("../config/emailTemplates");
const Subject = require("../models/Subject");
const { isObjectId, sendError } = require("../utils/helpers");

const LEVELS = ["Débutant", "Intermédiaire", "Avancé"];

// Nettoie une liste [{ subject, level }] : identifiants valides, sans doublon, et
// sans jamais laisser l'utilisateur s'attribuer lui-même le badge « verified ».
const normalizeSubjects = (list, defaultLevel, current = []) => {
  const seen = new Set();
  return (Array.isArray(list) ? list : []).reduce((acc, item) => {
    const id = String(item?.subject?._id || item?.subject || "");
    if (!isObjectId(id) || seen.has(id)) return acc;
    seen.add(id);
    const existing = current.find((e) => e.subject?.toString() === id);
    acc.push({
      subject: id,
      level: LEVELS.includes(item.level) ? item.level : defaultLevel,
      ...(existing?.verified ? { verified: true } : {}),
    });
    return acc;
  }, []);
};
exports.normalizeSubjects = normalizeSubjects;

// @desc    Update user profile
// @route   PUT /api/users/profile
// @access  Private
exports.updateProfile = async (req, res) => {
  try {
    const {
      firstName,
      lastName,
      email,
      phone,
      birthdate,
      city,
      country,
      github,
      linkedin,
      about,
      subjects, // Array of strings (subject names) for backward compatibility
      expertise, // Array of { subject: ObjectId, level: string }
      learningGoals, // Array of { subject: ObjectId, level: string }
    } = req.body;

    // Find user and update
    const user = await User.findById(req.user.id);

    if (!user) {
      return res.status(404).json({ message: "Utilisateur introuvable" });
    }

    // Update basic fields
    if (firstName !== undefined) user.firstName = firstName;
    if (lastName !== undefined) user.lastName = lastName;
    if (phone !== undefined) user.phone = phone;
    if (birthdate !== undefined) user.birthdate = birthdate;
    if (city !== undefined) user.city = city;
    if (country !== undefined) user.country = country;
    if (github !== undefined) user.github = github;
    if (linkedin !== undefined) user.linkedin = linkedin;
    if (about !== undefined) user.bio = about;

    // Le nom affiché dans toute l'application suit le prénom et le nom
    if (firstName !== undefined || lastName !== undefined) {
      const fullName = [user.firstName, user.lastName]
        .map((part) => (part || "").trim())
        .filter(Boolean)
        .join(" ");
      if (fullName) user.name = fullName;
    }

    // Handle email change : unicité + re-vérification obligatoire
    let emailChanged = false;
    const newEmail =
      typeof email === "string" ? email.trim().toLowerCase() : undefined;
    if (email !== undefined && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(newEmail || "")) {
      return res.status(400).json({ message: "Format d'email invalide" });
    }
    if (newEmail && newEmail !== user.email.toLowerCase()) {
      const existing = await User.findOne({ email: newEmail });
      if (existing && existing._id.toString() !== user._id.toString()) {
        return res
          .status(400)
          .json({ message: "Cet email est déjà utilisé par un autre compte" });
      }

      user.email = newEmail;
      // Un nouvel email = compte à re-vérifier
      user.emailVerified = false;
      user.emailVerificationToken = undefined;
      user.emailVerificationExpires = undefined;
      emailChanged = true;

      // Générer un nouveau token et envoyer l'email de vérification
      try {
        const verificationToken = generateVerificationToken();
        user.emailVerificationToken = verificationToken;
        user.emailVerificationExpires = Date.now() + 24 * 60 * 60 * 1000;

        const verificationUrl = `${process.env.FRONTEND_URL}/verify-email/${verificationToken}`;
        const transporter = createTransporter();
        if (transporter) {
          await transporter.sendMail({
            from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
            to: user.email,
            subject: "Vérifiez votre nouvel email – EDUHUB",
            html: verificationEmail(
              user.name || user.username,
              verificationUrl
            ),
          });
        }
      } catch (emailError) {
        console.error("Failed to send re-verification email:", emailError);
      }
    }

    // Update expertise (new format: array of { subject, level })
    if (expertise !== undefined) {
      if (!user.monitorProfile) user.monitorProfile = {};
      user.monitorProfile.expertise = normalizeSubjects(
        expertise,
        "Intermédiaire",
        user.monitorProfile.expertise
      );
      // Automatically set isMonitor if they have expertise
      if (user.monitorProfile.expertise.length > 0) {
        user.isMonitor = true;
      }
    } else if (subjects !== undefined) {
      // Ancien format : noms de matières, convertis en identifiants
      if (!user.monitorProfile) user.monitorProfile = {};
      const names = (Array.isArray(subjects) ? subjects : []).filter(
        (name) => typeof name === "string"
      );
      const docs = await Subject.find({ name: { $in: names } }).select("_id");
      user.monitorProfile.expertise = normalizeSubjects(
        docs.map((doc) => ({ subject: doc._id })),
        "Intermédiaire",
        user.monitorProfile.expertise
      );
    }

    // Update learning goals
    if (learningGoals !== undefined) {
      user.learningGoals = normalizeSubjects(learningGoals, "Débutant");
    }

    await user.save();

    // Return updated user without password
    const updatedUser = await User.findById(user._id)
      .select("-password")
      .populate({
        path: "monitorProfile.expertise.subject",
        select: "name slug",
      })
      .populate({
        path: "learningGoals.subject",
        select: "name slug",
      });

    res.json({
      message: "Profil mis à jour avec succès",
      user: updatedUser,
      emailChanged,
    });
  } catch (error) {
    console.error("Error updating profile:", error);
    sendError(res, error, "Erreur lors de la mise à jour du profil");
  }
};

// @desc    Get current user profile
// @route   GET /api/users/profile
// @access  Private
exports.getProfile = async (req, res) => {
  try {
    const user = await User.findById(req.user.id)
      .select("-password")
      .populate({
        path: "monitorProfile.expertise.subject",
        select: "name slug",
      })
      .populate({
        path: "learningGoals.subject",
        select: "name slug",
      });

    if (!user) {
      return res.status(404).json({ message: "Utilisateur introuvable" });
    }

    res.json(user);
  } catch (error) {
    console.error("Error getting profile:", error);
    res.status(500).json({ message: "Erreur serveur" });
  }
};
