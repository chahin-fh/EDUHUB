const User = require("../models/User");
const jwt = require("jsonwebtoken");
const crypto = require("crypto");
const nodemailer = require("nodemailer");
const {
  verificationEmail,
  passwordResetEmail,
  passwordResetConfirmationEmail,
} = require("../config/emailTemplates");

// Doit rester égal à la contrainte minlength du modèle User
const MIN_PASSWORD_LENGTH = 8;

// Validate email format
const isValidEmail = (email) => {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return typeof email === "string" && emailRegex.test(email.trim());
};

// Validate password strength
const isValidPassword = (password) => {
  return typeof password === "string" && password.length >= MIN_PASSWORD_LENGTH;
};

// Une valeur attendue sous forme de texte non vide (refuse objets et tableaux)
const isText = (value) => typeof value === "string" && value.trim() !== "";

const PASSWORD_MESSAGE = `Le mot de passe doit contenir au moins ${MIN_PASSWORD_LENGTH} caractères`;

// Generate JWT
const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET , {
    expiresIn: "30d",
  });
};

// Create email transporter
const createTransporter = () => {
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASS) {
    return null;
  }

  const auth = {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  };

  // Serveur SMTP configuré dans .env, sinon Gmail par défaut
  if (process.env.EMAIL_HOST) {
    const port = Number(process.env.EMAIL_PORT) || 587;
    return nodemailer.createTransport({
      host: process.env.EMAIL_HOST,
      port,
      secure: port === 465,
      auth,
    });
  }

  return nodemailer.createTransport({ service: "gmail", auth });
};

// Generate reset token
const generateResetToken = () => {
  const resetToken = crypto.randomBytes(20).toString("hex");
  return crypto.createHash("sha256").update(resetToken).digest("hex");
};

// Generate email verification token
const generateVerificationToken = () => {
  const verificationToken = crypto.randomBytes(20).toString("hex");
  return crypto.createHash("sha256").update(verificationToken).digest("hex");
};

// Exported helpers (réutilisés par userController pour la re-vérification après changement d'email)
exports.generateVerificationToken = generateVerificationToken;
exports.createTransporter = createTransporter;

// Register a new user
exports.registerUser = async (req, res) => {
  try {
    const { name, username, email, password } = req.body;
    const effectiveName = isText(name) ? name.trim() : username;

    // Validation
    if (!isText(effectiveName) || !isText(email) || !isText(password)) {
      return res
        .status(400)
        .json({ message: "Tous les champs sont obligatoires" });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({ message: "Format d'email invalide" });
    }

    if (!isValidPassword(password)) {
      return res
        .status(400)
        .json({ message: PASSWORD_MESSAGE });
    }

    // Seul l'email identifie un compte : deux personnes peuvent porter le même nom
    const userExists = await User.findOne({ email: email.trim().toLowerCase() });

    if (userExists) {
      return res
        .status(400)
        .json({ message: "Un compte existe déjà avec cet email" });
    }

    // Generate email verification token
    const verificationToken = generateVerificationToken();

    const user = await User.create({
      name: effectiveName,
      username: isText(username) ? username.trim() : effectiveName,
      email: email.trim().toLowerCase(),
      password,
      emailVerificationToken: verificationToken,
      emailVerificationExpires: Date.now() + 24 * 60 * 60 * 1000, // 24 hours
    });

    if (user) {
      // Send verification email
      const verificationUrl = `${process.env.FRONTEND_URL}/verify-email/${verificationToken}`;

      const verificationMessage = verificationEmail(
        user.name || user.username,
        verificationUrl
      );

      let emailSent = false;
      try {
        const transporter = createTransporter();
        if (!transporter) {
          throw new Error("Email service is not configured");
        }
        const mailOptions = {
          from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
          to: user.email,
          subject: "Vérifiez votre email – EDUHUB",
          html: verificationMessage,
        };

        await transporter.sendMail(mailOptions);
        emailSent = true;
      } catch (emailError) {
        console.error("Failed to send verification email:", emailError);
        // Continue with registration even if email fails
      }

      res.status(201).json({
        _id: user._id,
        name: user.name || user.username,
        email: user.email,
        emailVerified: user.emailVerified,
        emailSent,
        message: emailSent
          ? "Inscription réussie ! Consultez votre boîte mail pour vérifier votre compte."
          : "Inscription réussie, mais l'email de vérification n'a pas pu être envoyé.",
        token: generateToken(user._id),
      });
    } else {
      res.status(400).json({ message: "Données utilisateur invalides" });
    }
  } catch (error) {
    // Deux inscriptions simultanées avec le même email
    if (error.code === 11000) {
      return res
        .status(400)
        .json({ message: "Un compte existe déjà avec cet email" });
    }
    console.error("Register error:", error);
    res.status(500).json({
      message: "Erreur serveur lors de l'inscription",
    });
  }
};

// Authenticate user and get token
exports.loginUser = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validation
    if (!isText(email) || !isText(password)) {
      return res
        .status(400)
        .json({ message: "L'email et le mot de passe sont obligatoires" });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() }).select("+password");

    if (!user) {
      return res.status(401).json({ message: "Email ou mot de passe incorrect" });
    }

    const isPasswordMatch = user.comparePassword
      ? await user.comparePassword(password)
      : await user.matchPassword(password);

    if (!isPasswordMatch) {
      return res.status(401).json({ message: "Email ou mot de passe incorrect" });
    }

    if (user.isActive === false) {
      return res.status(403).json({
        message: "Ce compte a été désactivé. Contactez un administrateur.",
      });
    }

    await User.updateOne({ _id: user._id }, { lastLogin: new Date() });

    res.status(200).json({
      _id: user._id,
      name: user.name || user.username,
      email: user.email,
      emailVerified: user.emailVerified,
      token: generateToken(user._id),
    });
  } catch (error) {
    console.error("Login error:", error);
    res
      .status(500)
      .json({ message: "Erreur serveur lors de la connexion" });
  }
};

// @desc    Get total user count
// @route   GET /api/auth/users/count
// @access  Private
exports.getUserCount = async (req, res) => {
  try {
    const count = await User.countDocuments();
    res.status(200).json({ count });
  } catch (error) {
    console.error("Get user count error:", error);
    res.status(500).json({
      message: "Erreur serveur",
    });
  }
};

// @desc    Forgot password
// @route   POST /api/auth/forgot-password
// @access  Public
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    if (!isText(email)) {
      return res.status(400).json({ message: "L'email est obligatoire" });
    }

    if (!isValidEmail(email)) {
      return res.status(400).json({ message: "Format d'email invalide" });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });

    if (!user) {
      return res.status(404).json({ message: "Aucun compte trouvé avec cet email" });
    }

    // Generate reset token
    const resetToken = generateResetToken();
    user.passwordResetToken = resetToken;
    user.passwordResetExpires = Date.now() + 10 * 60 * 1000; // 10 minutes

    await user.save();

    // Create reset URL
    const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;

    // Email message
    const message = passwordResetEmail(user.name || user.username, resetUrl);

    // Send email
    const transporter = createTransporter();
    if (!transporter) {
      return res.status(503).json({
        message: "Le service d'envoi d'email n'est pas configuré",
      });
    }
    const mailOptions = {
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to: user.email,
      subject: "Réinitialisation de votre mot de passe – EDUHUB",
      html: message,
    };

    await transporter.sendMail(mailOptions);

    res.status(200).json({
      message: "Email de réinitialisation envoyé",
      success: true,
    });
  } catch (error) {
    console.error("Forgot password error:", error);
    res.status(500).json({
      message: "Impossible d'envoyer l'email de réinitialisation. Réessayez plus tard.",
    });
  }
};

// @desc    Reset password
// @route   POST /api/auth/reset-password
// @access  Public
exports.resetPassword = async (req, res) => {
  try {
    const { token, newPassword } = req.body;

    if (!isText(token) || !isText(newPassword)) {
      return res.status(400).json({
        message: "Le lien de réinitialisation et le nouveau mot de passe sont obligatoires",
      });
    }

    if (!isValidPassword(newPassword)) {
      return res.status(400).json({
        message: PASSWORD_MESSAGE,
      });
    }

    const user = await User.findOne({
      passwordResetToken: token,
      passwordResetExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({
        message: "Lien de réinitialisation invalide ou expiré",
      });
    }

    // Update password
    user.password = newPassword;
    user.passwordResetToken = undefined;
    user.passwordResetExpires = undefined;

    await user.save();

    // Le mot de passe est déjà changé : l'échec de cet email ne doit pas faire
    // croire à l'utilisateur que l'opération a échoué.
    try {
      const transporter = createTransporter();
      if (transporter) {
        await transporter.sendMail({
          from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
          to: user.email,
          subject: "Mot de passe réinitialisé – EDUHUB",
          html: passwordResetConfirmationEmail(user.name || user.username),
        });
      }
    } catch (emailError) {
      console.error("Failed to send reset confirmation:", emailError.message);
    }

    res.status(200).json({
      message: "Mot de passe réinitialisé avec succès",
      success: true,
    });
  } catch (error) {
    console.error("Reset password error:", error);
    res.status(500).json({
      message: "Erreur serveur lors de la réinitialisation",
    });
  }
};

// @desc    Verify email
// @route   GET /api/auth/verify-email/:token
// @access  Public
exports.verifyEmail = async (req, res) => {
  try {
    const { token } = req.params;

    if (!isText(token)) {
      return res.status(400).json({
        message: "Le lien de vérification est obligatoire",
      });
    }

    const user = await User.findOne({
      emailVerificationToken: token,
      emailVerificationExpires: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({
        message: "Lien de vérification invalide ou expiré",
      });
    }

    // Mark email as verified
    user.emailVerified = true;
    user.emailVerificationToken = undefined;
    user.emailVerificationExpires = undefined;

    await user.save();

    res.status(200).json({
      message: "Email vérifié avec succès",
      success: true,
    });
  } catch (error) {
    console.error("Email verification error:", error);
    res.status(500).json({
      message: "Erreur serveur lors de la vérification de l'email",
    });
  }
};

// @desc    Resend verification email
// @route   POST /api/auth/resend-verification
// @access  Public
exports.resendVerificationEmail = async (req, res) => {
  try {
    const { email } = req.body;

    if (!isText(email)) {
      return res.status(400).json({
        message: "L'email est obligatoire",
      });
    }

    const user = await User.findOne({ email: email.trim().toLowerCase() });

    if (!user) {
      return res.status(404).json({
        message: "Aucun compte trouvé avec cet email",
      });
    }

    if (user.emailVerified) {
      return res.status(400).json({
        message: "Cet email est déjà vérifié",
      });
    }

    // Generate new verification token
    const verificationToken = generateVerificationToken();
    user.emailVerificationToken = verificationToken;
    user.emailVerificationExpires = Date.now() + 24 * 60 * 60 * 1000; // 24 hours

    await user.save();

    // Send verification email
    const verificationUrl = `${process.env.FRONTEND_URL}/verify-email/${verificationToken}`;

    const verificationMessage = verificationEmail(
      user.name || user.username,
      verificationUrl
    );

    const transporter = createTransporter();
    if (!transporter) {
      return res.status(503).json({
        message: "Le service d'envoi d'email n'est pas configuré",
      });
    }
    const mailOptions = {
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to: user.email,
      subject: "Vérifiez votre email – EDUHUB",
      html: verificationMessage,
    };

    await transporter.sendMail(mailOptions);

    res.status(200).json({
      message: "Email de vérification envoyé",
      success: true,
    });
  } catch (error) {
    console.error("Resend verification error:", error);
    res.status(500).json({
      message: "Impossible d'envoyer l'email de vérification. Réessayez plus tard.",
    });
  }
};


// @desc    Changer son mot de passe (utilisateur connecté)
// @route   PUT /api/auth/change-password
// @access  Private
exports.changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;

    if (!isText(currentPassword) || !isText(newPassword)) {
      return res.status(400).json({
        message: "Le mot de passe actuel et le nouveau sont obligatoires",
      });
    }
    if (!isValidPassword(newPassword)) {
      return res.status(400).json({ message: PASSWORD_MESSAGE });
    }

    const user = await User.findById(req.user._id).select("+password");
    if (!(await user.comparePassword(currentPassword))) {
      return res.status(400).json({ message: "Mot de passe actuel incorrect" });
    }

    user.password = newPassword;
    await user.save();

    return res
      .status(200)
      .json({ success: true, message: "Mot de passe modifié avec succès" });
  } catch (error) {
    console.error("Change password error:", error);
    return res
      .status(500)
      .json({ message: "Erreur serveur lors du changement de mot de passe" });
  }
};
