const Course = require("../models/Course");
const Enrollment = require("../models/Enrollment");
const fs = require("fs");
const path = require("path");
const CourseReview = require("../models/CourseReview");
const { sendError } = require("../utils/helpers");

const PUBLIC_STATUSES = ["active", "published"];
const DOCUMENTS_DIR = path.join(__dirname, "../uploads/documents");

// Champs qu'un moniteur peut renseigner. La note, le nombre d'inscrits, le
// propriétaire ou le chemin des fichiers ne viennent jamais du client.
const EDITABLE_FIELDS = [
  "title", "courseName", "description", "thumbnail", "previewVideo", "price",
  "discountPrice", "currency", "category", "subcategory", "tags", "level",
  "language", "modules", "duration", "requirements", "whatYouWillLearn",
  "targetAudience", "status", "hasCertificate",
];
const pickEditable = (body = {}) =>
  Object.fromEntries(
    EDITABLE_FIELDS.filter((key) => body[key] !== undefined).map((key) => [
      key,
      body[key],
    ])
  );

const idOf = (ref) => (ref?._id || ref)?.toString();

const isCourseOwner = (course, user) =>
  !!user &&
  [idOf(course.uploadedBy), idOf(course.instructor)].includes(
    user._id.toString()
  );

// Document du cours : fichier actuel, sinon ancien champ pdfFile.
// (documentFile est toujours un objet, même vide : il faut tester son contenu.)
const getCourseFile = (course) =>
  [course.documentFile, course.pdfFile].find((f) => f && (f.path || f.filename));

// Le chemin absolu enregistré peut venir d'une autre machine : on retombe alors
// sur le nom du fichier dans uploads/documents.
const resolveFilePath = (file) => {
  if (file.path && fs.existsSync(file.path)) return path.resolve(file.path);
  const name = file.filename || (file.path || "").split(/[\\/]/).pop();
  if (!name) return null;
  const local = path.join(DOCUMENTS_DIR, path.basename(name));
  return fs.existsSync(local) ? local : null;
};

// Version envoyée au navigateur : sans chemin serveur ni email, et sans le
// contenu des leçons réservées tant que l'utilisateur n'y a pas accès.
const toPublicCourse = (course, hasAccess = false) => {
  const data = course.toObject();
  ["documentFile", "pdfFile"].forEach((key) => {
    const file = data[key];
    if (file && (file.path || file.filename)) {
      data[key] = {
        originalName: file.originalName,
        mimetype: file.mimetype,
        size: file.size,
      };
    } else {
      delete data[key];
    }
  });
  if (data.uploader) delete data.uploader.email;
  if (!hasAccess) {
    (data.modules || []).forEach((mod) =>
      (mod.lessons || []).forEach((lesson) => {
        if (lesson.isFree) return;
        delete lesson.content;
        delete lesson.videoUrl;
        delete lesson.resources;
        lesson.locked = true;
      })
    );
  }
  return data;
};

// @desc    Upload a new course with document
// @route   POST /api/courses/upload
// @access  Private
exports.uploadCourse = async (req, res) => {
  try {
    const {
      courseName,
      description,
      category,
      level,
      price,
      language,
    } = req.body;
    const user = req.user;

    // Validation
    // Une validation refusée ne doit pas laisser le fichier sur le disque
    const reject = (message) => {
      if (req.file) fs.unlink(req.file.path, () => {});
      return res.status(400).json({ message });
    };

    if (!courseName || !courseName.trim()) {
      return reject("Le nom du cours est obligatoire");
    }

    if (!req.file) {
      return res.status(400).json({ message: "Veuillez joindre un document" });
    }

    const VALID_CATEGORIES = [
      "Développement Web",
      "Data Science",
      "Design",
      "Business",
      "Marketing",
      "Langues",
      "Autre",
    ];
    const VALID_LEVELS = ["Débutant", "Intermédiaire", "Avancé"];

    // Catégorie (validation stricte contre l'enum du modèle)
    let finalCategory = "Autre";
    if (category && VALID_CATEGORIES.includes(String(category))) {
      finalCategory = String(category);
    }

    // Niveau
    let finalLevel = "Débutant";
    if (level && VALID_LEVELS.includes(String(level))) {
      finalLevel = String(level);
    }

    // Prix : 0 si gratuit, sinon nombre positif (en EUR)
    let finalPrice = 0;
    if (price !== undefined && price !== null && price !== "") {
      const parsedPrice = Number(price);
      if (isNaN(parsedPrice) || parsedPrice < 0) {
        return reject("Le prix doit être un nombre positif");
      }
      finalPrice = Math.round(parsedPrice * 100) / 100;
    }

    // Langue : normalisée par le modèle (trim + défaut) — aucun code imposé
    let finalLanguage = "Français";
    if (language && String(language).trim()) {
      finalLanguage = String(language).trim();
    }

    // Create course document
    const course = await Course.create({
      title: courseName.trim(), // Required field
      courseName: courseName.trim(), // Legacy field
      description: description ? description.trim() : "",
      documentFile: {
        filename: req.file.filename,
        originalName: req.file.originalname,
        path: req.file.path,
        mimetype: req.file.mimetype,
        size: req.file.size,
      },
      uploadedBy: user._id,
      uploader: {
        username: user.username || user.name,
        email: user.email,
      },
      status: "published", // Use published instead of active
      price: finalPrice,
      category: finalCategory,
      level: finalLevel,
      language: finalLanguage,
    });

    res.status(201).json({
      success: true,
      message: "Cours publié avec succès",
      course: {
        _id: course._id,
        courseName: course.courseName,
        description: course.description,
        uploadedBy: course.uploader.username,
        uploadedAt: course.createdAt,
      },
    });
  } catch (error) {
    console.error("Upload course error:", error);

    // Clean up uploaded file in case of error
    if (req.file) {
      fs.unlink(req.file.path, (err) => {
        if (err) console.error("Error deleting file:", err);
      });
    }

    sendError(res, error, "Erreur lors de l'envoi du cours");
  }
};

// @desc    Get single course by ID (new route alias)
// @route   GET /api/courses/:id
// @access  Public
exports.getCourse = async (req, res) => {
  return exports.getCourseById(req, res);
};

// @desc    Create a course (instructor/admin)
// @route   POST /api/courses
// @access  Private (instructor/admin)
exports.createCourse = async (req, res) => {
  try {
    const payload = {
      ...pickEditable(req.body),
      instructor: req.user._id,
      uploadedBy: req.user._id,
      uploader: {
        username: req.user.username || req.user.name,
        email: req.user.email,
      },
    };

    const course = await Course.create(payload);
    return res.status(201).json({ success: true, course });
  } catch (error) {
    console.error("Create course error:", error);
    return sendError(res, error, "Erreur lors de la création du cours");
  }
};

// @desc    Update a course (instructor/admin)
// @route   PATCH /api/courses/:id
// @access  Private (instructor/admin)
exports.updateCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ message: "Cours introuvable" });
    }

    if (!isCourseOwner(course, req.user) && req.user.role !== "admin") {
      return res
        .status(403)
        .json({ message: "Vous ne pouvez pas modifier ce cours" });
    }

    const changes = pickEditable(req.body);
    // Le modèle garde title et courseName synchronisés à la création seulement
    if (changes.title && !changes.courseName) changes.courseName = changes.title;
    if (changes.courseName && !changes.title) changes.title = changes.courseName;
    Object.assign(course, changes);
    await course.save();

    return res.status(200).json({ success: true, course });
  } catch (error) {
    console.error("Update course error:", error);
    return sendError(res, error, "Erreur lors de la modification du cours");
  }
};

// @desc    Delete a course (instructor/admin)
// @route   DELETE /api/courses/:id
// @access  Private (instructor/admin)
exports.deleteCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ message: "Cours introuvable" });
    }

    if (!isCourseOwner(course, req.user) && req.user.role !== "admin") {
      return res
        .status(403)
        .json({ message: "Vous ne pouvez pas supprimer ce cours" });
    }

    const files = [course.documentFile, course.pdfFile]
      .filter((f) => f && (f.path || f.filename))
      .map(resolveFilePath)
      .filter(Boolean);

    await Course.findByIdAndDelete(req.params.id);
    await Promise.all([
      Enrollment.deleteMany({ course: req.params.id }),
      CourseReview.deleteMany({ course: req.params.id }),
    ]);

    files.forEach((file) =>
      fs.unlink(file, (err) => {
        if (err) console.error("Error deleting file:", err.message);
      })
    );

    return res
      .status(200)
      .json({ success: true, message: "Cours supprimé" });
  } catch (error) {
    console.error("Delete course error:", error);
    return sendError(res, error, "Erreur lors de la suppression du cours");
  }
};

// @desc    Enroll in a course
// @route   POST /api/courses/:id/enroll
// @access  Private (student)
exports.enrollCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ message: "Cours introuvable" });
    }

    if (!PUBLIC_STATUSES.includes(course.status)) {
      return res
        .status(400)
        .json({ message: "Ce cours n'est pas ouvert aux inscriptions" });
    }
    if (isCourseOwner(course, req.user)) {
      return res
        .status(400)
        .json({ message: "Vous êtes l'auteur de ce cours" });
    }

    // ⚠️ Blocage des cours payants commenté (partie paiement désactivée) :
    // tous les cours sont inscriptibles directement, sans paiement.
    // if (course.price > 0) {
    //   return res
    //     .status(402)
    //     .json({
    //       message: "Ce cours est payant, veuillez procéder au paiement",
    //     });
    // }

    const enrollment = await Enrollment.findOneAndUpdate(
      { student: req.user._id, course: req.params.id },
      {
        $setOnInsert: {
          student: req.user._id,
          course: req.params.id,
          paymentStatus: "completed",
          status: "active",
        },
      },
      { new: true, upsert: true }
    );

    await Course.updateOne(
      { _id: course._id },
      { studentsEnrolled: await Enrollment.countDocuments({ course: course._id }) }
    );

    return res.status(200).json({ success: true, enrollment });
  } catch (error) {
    if (error?.code === 11000) {
      return res
        .status(200)
        .json({ success: true, message: "Vous êtes déjà inscrit à ce cours" });
    }
    console.error("Enroll course error:", error);
    return sendError(res, error, "Erreur lors de l'inscription au cours");
  }
};

// @desc    Get my enrolled courses
// @route   GET /api/courses/my/enrolled
// @access  Private
exports.getMyCourses = async (req, res) => {
  try {
    const found = await Enrollment.find({
      student: req.user._id,
      status: { $in: ["active", "completed"] },
    })
      .populate("course")
      .sort({ enrolledAt: -1 });

    // Un cours supprimé laisse une inscription sans cours : on l'ignore
    const enrollments = found
      .filter((e) => e.course)
      .map((e) => ({
        ...e.toObject(),
        course: toPublicCourse(e.course, true),
      }));

    return res
      .status(200)
      .json({ success: true, count: enrollments.length, enrollments });
  } catch (error) {
    console.error("Get my courses error:", error);
    return res
      .status(500)
      .json({ message: "Erreur lors du chargement des cours"  });
  }
};

// @desc    Get instructor courses
// @route   GET /api/courses/instructor/my-courses
// @access  Private (instructor/admin)
exports.getInstructorCourses = async (req, res) => {
  try {
    const courses = await Course.find({ instructor: req.user._id }).sort({
      createdAt: -1,
    });
    return res
      .status(200)
      .json({ success: true, count: courses.length, courses });
  } catch (error) {
    console.error("Get instructor courses error:", error);
    return res.status(500).json({
      message: "Erreur lors du chargement des cours" 
    });
  }
};

// @desc    Update course progress
// @route   PATCH /api/courses/:id/progress
// @access  Private
exports.updateProgress = async (req, res) => {
  try {
    const { moduleId, lessonId, completed, timeSpent } = req.body;
    if (!moduleId || !lessonId) {
      return res
        .status(400)
        .json({ message: "moduleId et lessonId sont obligatoires" });
    }

    const enrollment = await Enrollment.findOne({
      student: req.user._id,
      course: req.params.id,
    });
    if (!enrollment) {
      return res.status(404).json({ message: "Vous n'êtes pas inscrit à ce cours" });
    }

    const existing = enrollment.progress.find(
      (p) =>
        p.moduleId?.toString() === moduleId &&
        p.lessonId?.toString() === lessonId
    );

    if (existing) {
      if (typeof completed === "boolean") {
        existing.completed = completed;
        existing.completedAt = completed ? new Date() : undefined;
      }
      if (typeof timeSpent === "number") {
        existing.timeSpent = (existing.timeSpent || 0) + timeSpent;
      }
    } else {
      enrollment.progress.push({
        moduleId,
        lessonId,
        completed: !!completed,
        completedAt: completed ? new Date() : undefined,
        timeSpent: typeof timeSpent === "number" ? timeSpent : undefined,
      });
    }

    enrollment.lastAccessedAt = new Date();

    const course = await Course.findById(req.params.id).select("modules");
    const lessonIds = new Set(
      (course?.modules || []).flatMap((m) =>
        (m.lessons || []).map((l) => l._id.toString())
      )
    );
    const totalLessons = lessonIds.size;
    // Une leçon supprimée du cours ne compte plus dans la progression
    const completedLessons = enrollment.progress.filter(
      (p) => p.completed && lessonIds.has(p.lessonId?.toString())
    ).length;

    enrollment.completionPercentage = totalLessons
      ? Math.min(100, Math.round((completedLessons / totalLessons) * 100))
      : 0;

    if (enrollment.completionPercentage >= 100) {
      enrollment.status = "completed";
      enrollment.completedAt = enrollment.completedAt || new Date();
    } else if (enrollment.status === "completed") {
      // Une leçon a été décochée : le cours n'est plus terminé
      enrollment.status = "active";
      enrollment.completedAt = undefined;
    }

    await enrollment.save();
    return res.status(200).json({ success: true, enrollment });
  } catch (error) {
    console.error("Update progress error:", error);
    return sendError(res, error, "Erreur lors de l'enregistrement de la progression");
  }
};

// @desc    Get all courses
// @route   GET /api/courses
// @access  Public
exports.getAllCourses = async (req, res) => {
  try {
    // Public : cours publiés. Un auteur voit aussi ses brouillons, un admin tous.
    let filter = { status: { $in: PUBLIC_STATUSES } };
    if (req.user?.role === "admin") {
      filter = { status: { $ne: "archived" } };
    } else if (req.user) {
      filter = {
        $or: [
          filter,
          { uploadedBy: req.user._id, status: { $ne: "archived" } },
          { instructor: req.user._id, status: { $ne: "archived" } },
        ],
      };
    }

    const found = await Course.find(filter)
      .populate("uploadedBy", "username name avatar")
      .populate("instructor", "username name avatar")
      .sort({ createdAt: -1 });
    const courses = found.map((course) => toPublicCourse(course));

    res.status(200).json({
      success: true,
      count: courses.length,
      courses,
    });
  } catch (error) {
    console.error("Get courses error:", error);
    res.status(500).json({
      message: "Erreur lors du chargement des cours" 
    });
  }
};

// @desc    Get single course by ID
// @route   GET /api/courses/:id
// @access  Public
exports.getCourseById = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id)
      .populate("uploadedBy", "username name avatar")
      .populate("instructor", "username name avatar");

    const canManage =
      !!course &&
      (req.user?.role === "admin" || isCourseOwner(course, req.user));
    const isEnrolled =
      !!course &&
      !!req.user &&
      !!(await Enrollment.exists({
        student: req.user._id,
        course: course._id,
        status: { $in: ["active", "completed"] },
      }));

    if (
      !course ||
      (!PUBLIC_STATUSES.includes(course.status) && !canManage && !isEnrolled)
    ) {
      return res.status(404).json({ message: "Cours introuvable" });
    }

    res.status(200).json({
      success: true,
      course: toPublicCourse(course, canManage || isEnrolled),
      isEnrolled,
      canManage,
    });
  } catch (error) {
    console.error("Get course error:", error);
    res.status(500).json({
      message: "Erreur lors du chargement des cours" 
    });
  }
};

// @desc    Download course document
// @route   GET /api/courses/:id/download
// @access  Public
exports.downloadCourse = async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);

    if (!course) {
      return res.status(404).json({ message: "Cours introuvable" });
    }

    // Seuls les étudiants inscrits à CE cours peuvent télécharger le document.
    // Le créateur du cours et les admins sont exemptés.
    const isOwner = isCourseOwner(course, req.user);

    if (req.user.role !== "admin" && !isOwner) {
      const enrollment = await Enrollment.findOne({
        student: req.user._id,
        course: req.params.id,
        status: { $in: ["active", "completed"] },
      });

      if (!enrollment) {
        return res.status(403).json({
          message:
            "Vous devez être inscrit à ce cours pour télécharger son contenu",
        });
      }
    }

    const fileData = getCourseFile(course);
    const filePath = fileData && resolveFilePath(fileData);

    if (!filePath) {
      return res
        .status(404)
        .json({ message: "Le document de ce cours est introuvable" });
    }

    res.download(filePath, fileData.originalName || path.basename(filePath), (err) => {
      if (err) {
        console.error("Download error:", err);
      }
    });
  } catch (error) {
    console.error("Download course error:", error);
    res.status(500).json({
      message: "Erreur lors du téléchargement" 
    });
  }
};
