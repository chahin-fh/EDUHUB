const mongoose = require("mongoose");
const { uniqueSlug } = require("../utils/helpers");

const lessonSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
  },
  type: {
    type: String,
    enum: ["video", "text", "quiz", "assignment"],
    default: "video",
  },
  content: String,
  videoUrl: String,
  duration: Number,
  order: Number,
  isFree: {
    type: Boolean,
    default: false,
  },
  resources: [
    {
      name: String,
      url: String,
      type: String,
    },
  ],
});

const moduleSchema = new mongoose.Schema({
  title: {
    type: String,
    required: true,
  },
  description: String,
  order: Number,
  lessons: [lessonSchema],
});

const courseSchema = new mongoose.Schema(
  {
    // New schema
    title: {
      type: String,
      required: true,
      trim: true,
    },
    slug: {
      type: String,
      unique: true,
      sparse: true,
    },
    description: {
      type: String,
      required: function () {
        return (
          !(this.documentFile && this.documentFile.path) &&
          !(this.pdfFile && this.pdfFile.path)
        );
      },
    },
    instructor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: function () {
        return !this.uploadedBy;
      },
    },

    // Media
    thumbnail: String,
    previewVideo: String,

    // Pricing
    price: {
      type: Number,
      required: true,
      min: 0,
      default: 0,
    },
    discountPrice: Number,
    currency: {
      type: String,
      default: "EUR",
    },

    // Category
    category: {
      type: String,
      required: true,
      enum: [
        "Développement Web",
        "Data Science",
        "Design",
        "Business",
        "Marketing",
        "Langues",
        "Autre",
      ],
      default: "Autre",
    },
    subcategory: String,
    tags: [String],

    // Level
    level: {
      type: String,
      enum: ["Débutant", "Intermédiaire", "Avancé"],
      required: true,
      default: "Débutant",
    },

    // Content
    language: {
      type: String,
      default: "Français",
    },
    modules: [moduleSchema],

    // Info
    duration: Number,
    requirements: [String],
    whatYouWillLearn: [String],
    targetAudience: [String],

    // Stats
    studentsEnrolled: {
      type: Number,
      default: 0,
    },
    rating: {
      type: Number,
      default: 0,
      min: 0,
      max: 5,
    },
    reviewsCount: {
      type: Number,
      default: 0,
    },

    // Status
    status: {
      type: String,
      enum: ["draft", "published", "archived", "active", "inactive", "pending"],
      default: "draft",
    },
    publishedAt: Date,

    // Certificate
    hasCertificate: {
      type: Boolean,
      default: true,
    },

    // Legacy fields (backward compatibility with current document upload flow)
    courseName: {
      type: String,
      trim: true,
      maxlength: [100, "Course name cannot exceed 100 characters"],
    },
    pdfFile: {
      filename: String,
      originalName: String,
      path: String,
      mimetype: String,
      size: Number,
    },
    documentFile: {
      filename: String,
      originalName: String,
      path: String,
      mimetype: String,
      size: Number,
    },
    uploadedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
    },
    uploader: {
      username: String,
      email: String,
    },
  },
  {
    timestamps: true,
  }
);

// Index for search
// ⚠️ language_override: "docLang" (champ inexistant) → MongoDB ne valide plus le
// champ `language` contre ses codes de langue. On peut donc stocker n'importe
// quelle valeur : « Français », « Arabe », etc. La recherche texte utilise la
// langue par défaut (english) sans erreur.
courseSchema.index(
  { title: "text", description: "text", tags: "text" },
  { language_override: "docLang" }
);

// Keep legacy and new fields in sync
courseSchema.pre("validate", function (next) {
  if (!this.title && this.courseName) this.title = this.courseName;
  if (!this.courseName && this.title) this.courseName = this.title;

  if (!this.instructor && this.uploadedBy) this.instructor = this.uploadedBy;
  if (!this.uploadedBy && this.instructor) this.uploadedBy = this.instructor;

  // Normaliser la langue : trim + valeur par défaut si vide
  // (aucune contrainte de code : l'index texte utilise language_override)
  if (this.language !== undefined) {
    const trimmedLang = String(this.language).trim();
    this.language = trimmedLang || "Français";
  }

  next();
});

// Generate slug before save
courseSchema.pre("save", async function () {
  if (this.isModified("title") && this.title) {
    this.slug = await uniqueSlug(this.constructor, this.title, this._id);
  }
});

module.exports = mongoose.model("Course", courseSchema);
