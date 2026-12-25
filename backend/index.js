const path = require("path");

// À charger AVANT tout autre module : certains lisent process.env à l'import
// (CORS, email…). Pas d'« override » : les variables définies par l'environnement
// (docker-compose, hébergeur) restent prioritaires sur le fichier .env.
require("dotenv").config({ path: path.resolve(__dirname, ".env") });

const express = require("express");
const http = require("http");
const socketIo = require("socket.io");
const mongoose = require("mongoose");
const bodyParser = require("body-parser");
const passport = require("passport");
const session = require("express-session");
const {
    helmet,
    limiter,
    corsOptions,
    cors,
} = require("./middleware/security");
const sanitizeInput = require("./middleware/sanitize");
const registerSockets = require("./socket");


// Load environment variables from the root .env file.
// Do not override variables already set by Docker/Compose.
require("dotenv").config({
    path: path.resolve(__dirname, ".env"),
    override: false,
});

// Passport Config
require("./config/passport")(passport);

const app = express();
const server = http.createServer(app);
const io = socketIo(server, {
    cors: corsOptions,
});

// Expose io aux contrôleurs (ex: notification de statut de demande)
app.set("io", io);

// Signalisation des appels et notifications temps réel
registerSockets(io);

// Derrière un proxy (Render, Nginx…) : TRUST_PROXY=1 pour que la limite de
// requêtes s'applique à l'IP du visiteur et non à celle du proxy.
if (process.env.TRUST_PROXY) {
    app.set("trust proxy", Number(process.env.TRUST_PROXY) || 1);
}

// Middleware
// crossOriginResourcePolicy: "cross-origin" permet au frontend (http://localhost:3000)
// de charger les ressources statiques servies par le backend (ex: avatars dans /uploads).
app.use(
    helmet({
        crossOriginResourcePolicy: { policy: "cross-origin" },
    })
);
app.use(cors(corsOptions));

// Fichiers publics (avatars, pièces jointes de chat). Les documents de cours
// passent uniquement par /api/courses/:id/download, qui vérifie l'inscription.
app.use("/uploads/documents", (req, res) => {
    res.status(404).json({ message: "Fichier introuvable" });
});
app.use(
    "/uploads",
    express.static(path.join(__dirname, "uploads"), {
        setHeaders: (res, filePath) => {
            // Seules les images et les PDF s'ouvrent dans le navigateur
            if (!/\.(png|jpe?g|gif|webp|pdf)$/i.test(filePath)) {
                res.setHeader("Content-Disposition", "attachment");
            }
        },
    })
);

app.use(limiter);

// ⚠️ Webhook Stripe commenté (partie paiement désactivée)
// const paymentController = require("./controllers/paymentController");
// app.post("/api/payment/webhook", express.raw({ type: "application/json" }), paymentController.webhookCheckout);

app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(sanitizeInput);

// Express session
app.use(
    session({
        secret: process.env.SESSION_SECRET || "a-super-secret-key",
        resave: false,
        saveUninitialized: false,
    })
);

// Passport middleware
app.use(passport.initialize());
app.use(passport.session());

// Database connection
const connectDB = async () => {
    try {
        // Inside Docker, always try the compose service name first.
        // This ignores a stale .env that still says localhost.
        const inDocker = require("fs").existsSync("/.dockerenv");
        const candidates = [
            inDocker && "mongodb://mongo:27017/EDUHUB",
            process.env.MONGODB_URI,
            process.env.MONGO_URL,
            "mongodb://localhost:27017/EDUHUB",
        ].filter(Boolean);

        if (candidates.length === 0) {
            throw new Error("Missing MONGODB_URI or MONGO_URL environment variable");
        }

        let lastError;
        for (const uri of candidates) {
            try {
                await mongoose.connect(uri);
                console.log("✓ Connected to MongoDB successfully");
                return;
            } catch (err) {
                lastError = err;
                console.error("✗ MongoDB connection failed for URI:", uri.replace(/\/\/[^@/]*@/, "//***@"));
                console.error("  ", err.message);
            }
        }

        throw lastError || new Error("Unable to connect to MongoDB");
    } catch (error) {
        console.error("✗ Error connecting to MongoDB:", error.message);
        process.exit(1);
    }
};

connectDB();

const authRoutes = require("./routes/auth");
const coursesRoutes = require("./routes/courses");
const establishmentRoutes = require("./routes/establishment");
const mentorsRoutes = require("./routes/mentors");
const usersRoutes = require("./routes/users");
const monitorRoutes = require("./routes/monitor");
const usersListRoutes = require("./routes/usersList");
const contactRoutes = require("./routes/contact");
const chatRoutes = require("./routes/chat");
const matchingRoutes = require("./routes/matching");
const reviewsRoutes = require("./routes/reviews");
const courseReviewsRoutes = require("./routes/courseReviews");
// const paymentRoutes = require("./routes/payment"); // ⚠️ Paiement commenté
const statsRoutes = require("./routes/stats");
const adminRoutes = require("./routes/admin");

app.use("/api/subjects", require("./routes/subjects"));

// Routes
app.use("/api/auth", authRoutes);
app.use("/api/courses", coursesRoutes);
app.use("/api/establishments", establishmentRoutes);
app.use("/api/mentors", mentorsRoutes);
app.use("/api/users", usersRoutes);
app.use("/api/monitor", monitorRoutes);
app.use("/api/usersList", usersListRoutes);
app.use("/api/contact", contactRoutes);
app.use("/api/chat", chatRoutes);
app.use("/api/matching", matchingRoutes);
app.use("/api/reviews", reviewsRoutes);
app.use("/api/course-reviews", courseReviewsRoutes);
// app.use("/api/payment", paymentRoutes); // ⚠️ Paiement commenté
app.use("/api/stats", statsRoutes);
app.use("/api/admin", adminRoutes);

app.get("/", (req, res) => {
    res.json({ message: "API is running", status: "ok" });
});

// Error handling middleware
app.use((err, req, res, next) => {
    // Fichier trop volumineux ou champ inattendu : erreur du client, pas du serveur
    if (err.name === "MulterError") {
        return res.status(400).json({
            message:
                err.code === "LIMIT_FILE_SIZE"
                    ? "Le fichier est trop volumineux"
                    : "Fichier invalide",
        });
    }

    const status = err.status || 500;
    if (status >= 500) console.error("Error:", err);
    return res.status(status).json({
        message: status >= 500 ? "Erreur interne du serveur" : err.message,
    });
});

// 404 handler
app.use((req, res) => {
    res.status(404).json({ message: "Route not found" });
});

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
    console.log(`✓ Server is running on port ${PORT}`);
});