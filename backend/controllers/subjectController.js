const Subject = require('../models/Subject');
const User = require('../models/User');
const { sendError } = require('../utils/helpers');

// @desc    Get all subjects
// @route   GET /api/subjects
// @access  Public
exports.getSubjects = async (req, res) => {
  try {
    const subjects = await Subject.find().sort({ name: 1 }).collation({ locale: 'fr' });
    res.json(subjects);
  } catch (err) {
    console.error(err.message);
    sendError(res, err, 'Erreur serveur');
  }
};

// @desc    Add a new subject
// @route   POST /api/subjects
// @access  Private/Admin
exports.addSubject = async (req, res) => {
  const { name, category } = req.body;

  if (typeof name !== 'string' || !name.trim()) {
    return res.status(400).json({ message: 'Le nom de la matière est obligatoire' });
  }

  try {
    const newSubject = new Subject({
      name,
      category: category || '',
    });

    const subject = await newSubject.save();
    res.status(201).json(subject);
  } catch (err) {
    console.error(err.message);
    if (err.code === 11000) {
      return res.status(400).json({ message: 'Cette matière existe déjà' });
    }
    sendError(res, err, 'Erreur serveur');
  }
};

// @desc    Update a subject
// @route   PUT /api/subjects/:id
// @access  Private/Admin
exports.updateSubject = async (req, res) => {
  const { name, category } = req.body;

  try {
    let subject = await Subject.findById(req.params.id);

    if (!subject) return res.status(404).json({ message: 'Matière introuvable' });

    if (name !== undefined) subject.name = name;
    if (category !== undefined) subject.category = category;
    await subject.save();

    res.json(subject);
  } catch (err) {
    console.error(err.message);
    if (err.code === 11000) {
      return res.status(400).json({ message: 'Cette matière existe déjà' });
    }
    sendError(res, err, 'Erreur serveur');
  }
};

// @desc    Delete a subject
// @route   DELETE /api/subjects/:id
// @access  Private/Admin
exports.deleteSubject = async (req, res) => {
  try {
    const subject = await Subject.findByIdAndDelete(req.params.id);

    if (!subject) {
      return res.status(404).json({ message: 'Matière introuvable' });
    }

    // Retirer la matière des profils : une référence orpheline casserait l'affichage
    await User.updateMany(
      {
        $or: [
          { 'monitorProfile.expertise.subject': subject._id },
          { 'learningGoals.subject': subject._id },
        ],
      },
      {
        $pull: {
          'monitorProfile.expertise': { subject: subject._id },
          learningGoals: { subject: subject._id },
        },
      }
    );

    res.json({ success: true, message: 'Matière supprimée' });
  } catch (err) {
    console.error(err.message);
    sendError(res, err, 'Erreur serveur');
  }
};
