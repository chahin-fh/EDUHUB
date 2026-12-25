const express = require("express");
const router = express.Router();
const { sendContactMessage } = require("../controllers/contactController");
const { contactLimiter } = require("../middleware/security");

// @desc    Send contact form message
// @route   POST /api/contact
// @access  Public
router.post("/", contactLimiter, sendContactMessage);

module.exports = router;
