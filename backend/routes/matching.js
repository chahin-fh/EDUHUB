const express = require("express");
const router = express.Router();
const { validateIdParam } = require("../utils/helpers");

router.param("id", validateIdParam);
const protect = require("../middleware/authMiddleware");
const requireEmailVerification = require("../middleware/emailVerification");
// ⚠️ Restriction « payer pour contacter les moniteurs » commentée :
// const requirePaidEnrollment = require("../middleware/enrollment");
const {
  findMentorsBySubject,
  getMatchingSubjects,
  createMatchRequest,
  respondToMatchRequest,
  getMyMatchRequests,
} = require("../controllers/matchingController");

// @route   GET /api/matching/subjects
// @desc    Get all subjects with mentor counts
// @access  Public
router.get("/subjects", getMatchingSubjects);

// @route   GET /api/matching/find
// @desc    Find students who teach a subject
// @access  Private
router.get("/find", protect, findMentorsBySubject);

// @route   GET /api/matching/requests
// @desc    Get user's match requests
// @access  Private
router.get("/requests", protect, getMyMatchRequests);

// @route   POST /api/matching/request
// @desc    Create a match request
// @access  Private (email vérifié + paiement d'un cours requis)
router.post(
  "/request",
  protect,
  requireEmailVerification,
  // requirePaidEnrollment, // ⚠️ Restriction paiement commentée
  createMatchRequest
);

// @route   PATCH /api/matching/request/:id
// @desc    Accept or decline a match request
// @access  Private (email vérifié requis)
router.patch(
  "/request/:id",
  protect,
  requireEmailVerification,
  respondToMatchRequest
);

module.exports = router;
