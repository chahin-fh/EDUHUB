export interface CourseFile {
  originalName?: string;
  mimetype?: string;
  size?: number;
}

export interface CourseAuthor {
  _id?: string;
  username?: string;
  name?: string;
  avatar?: string;
}

export interface Lesson {
  _id: string;
  title: string;
  type?: "video" | "text" | "quiz" | "assignment";
  content?: string;
  videoUrl?: string;
  duration?: number;
  isFree?: boolean;
  // Contenu réservé aux inscrits (retiré par l'API)
  locked?: boolean;
  resources?: { name?: string; url?: string }[];
}

export interface CourseModule {
  _id: string;
  title: string;
  description?: string;
  lessons: Lesson[];
}

export interface Course {
  _id: string;
  title?: string;
  courseName?: string;
  description?: string;
  category?: string;
  level?: string;
  language?: string;
  price?: number;
  status?: string;
  rating?: number;
  reviewsCount?: number;
  studentsEnrolled?: number;
  createdAt?: string;
  updatedAt?: string;
  documentFile?: CourseFile;
  pdfFile?: CourseFile;
  uploadedBy?: CourseAuthor | null;
  instructor?: CourseAuthor | null;
  uploader?: CourseAuthor;
  modules?: CourseModule[];
}

export const courseTitle = (course: Course) =>
  course.title || course.courseName || "Cours sans titre";

export const courseAuthor = (course: Course): CourseAuthor | undefined =>
  course.uploadedBy || course.instructor || course.uploader;

export const courseFile = (course: Course) =>
  course.documentFile || course.pdfFile;

export const isPublished = (course: Course) =>
  course.status === "active" || course.status === "published";

const STATUS_LABELS: Record<string, string> = {
  draft: "Brouillon",
  pending: "En attente",
  inactive: "Désactivé",
  archived: "Archivé",
};
export const statusLabel = (status?: string) =>
  STATUS_LABELS[status || ""] || "Non publié";

export const priceLabel = (price?: number) =>
  price
    ? `${price.toLocaleString("fr-FR", { maximumFractionDigits: 2 })} €`
    : "Gratuit";

// Anciens cours : la langue pouvait être un code (« fr »)
const LANGUAGE_LABELS: Record<string, string> = {
  fr: "Français",
  en: "Anglais",
  es: "Espagnol",
  de: "Allemand",
  it: "Italien",
  none: "Autre",
};
export const languageLabel = (language?: string) =>
  language ? LANGUAGE_LABELS[language] || language : "";

export const fileExtension = (file?: CourseFile) =>
  file?.originalName?.match(/\.([a-z0-9]{2,5})$/i)?.[1].toUpperCase() ||
  (file?.mimetype === "application/pdf" ? "PDF" : "Document");

export function formatFileSize(bytes?: number) {
  if (!bytes) return "";
  const units = ["o", "Ko", "Mo", "Go"];
  const i = Math.min(
    Math.floor(Math.log(bytes) / Math.log(1024)),
    units.length - 1
  );
  return `${(bytes / 1024 ** i).toLocaleString("fr-FR", {
    maximumFractionDigits: 1,
  })} ${units[i]}`;
}

export const formatDate = (value?: string) =>
  value
    ? new Date(value).toLocaleDateString("fr-FR", {
        year: "numeric",
        month: "long",
        day: "numeric",
      })
    : "";
