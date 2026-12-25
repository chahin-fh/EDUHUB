const { contactNotificationEmail } = require("../config/emailTemplates");
const { createTransporter } = require("./authController");

// @desc    Send contact form message
// @route   POST /api/contact
// @access  Public
const sendContactMessage = async (req, res) => {
  try {
    const [name, email, subject, phone, message] = [
      "name",
      "email",
      "subject",
      "phone",
      "message",
    ].map((key) =>
      typeof req.body[key] === "string"
        ? req.body[key].trim().slice(0, key === "message" ? 5000 : 200)
        : ""
    );

    // Validation
    if (!name || !email || !message) {
      return res.status(400).json({
        success: false,
        message: "Veuillez fournir votre nom, votre email et un message",
      });
    }

    // Email validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      return res.status(400).json({
        success: false,
        message: "Veuillez fournir une adresse email valide",
      });
    }

    // Destinataire : CONTACT_EMAIL, sinon le compte d'envoi
    const recipient = process.env.CONTACT_EMAIL || process.env.EMAIL_USER;

    const transporter = createTransporter();
    if (!transporter) {
      return res.status(503).json({
        success: false,
        message:
          "Le service d'envoi d'email n'est pas configuré (EMAIL_USER / EMAIL_PASS manquants).",
      });
    }

    // Email content
    const mailOptions = {
      from: process.env.EMAIL_FROM || process.env.EMAIL_USER,
      to: recipient,
      replyTo: email,
      subject: subject
        ? `📩 [${subject}] Nouveau message de contact – ${name}`
        : `📩 Nouveau message de contact – ${name}`,
      html: contactNotificationEmail({ name, email, subject, phone, message }),
    };

    // Send email
    await transporter.sendMail(mailOptions);

    res.status(200).json({
      success: true,
      message: "Message envoyé ! Nous vous répondrons rapidement.",
    });
  } catch (error) {
    console.error("Error sending contact email:", error);

    res.status(500).json({
      success: false,
      message: "L'envoi du message a échoué. Réessayez plus tard.",
    });
  }
};

module.exports = {
  sendContactMessage,
};
