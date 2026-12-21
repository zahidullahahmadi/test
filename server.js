
const express = require("express");
const {
    randomBytes,
    scrypt,
    timingSafeEqual
} = require("crypto");
const { promisify } = require("util");
const path = require("path");
const db = require("./database");

const app = express();
const PORT = 3000;
const HOST = "0.0.0.0";

const scryptAsync = promisify(scrypt);

// ==========================================
// 1. Middleware
// ==========================================

app.use(express.json({ limit: "10kb" }));

// ==========================================
// 2. Serve Project Files
// ==========================================

app.get("/", (req, res) => {
    res.sendFile(path.join(__dirname, "dashboard.html"));
});

app.get("/index.html", (req, res) => {
    res.sendFile(path.join(__dirname, "index.html"));
});

app.get("/register.html", (req, res) => {
    res.sendFile(path.join(__dirname, "register.html"));
});

app.get("/offer.html", (req, res) => {
    res.sendFile(path.join(__dirname, "offer.html"));
});

app.get("/style.css", (req, res) => {
    res.sendFile(path.join(__dirname, "style.css"));
});

app.get("/script.js", (req, res) => {
    res.sendFile(path.join(__dirname, "script.js"));
});

// ==========================================
// 3. Database Health Check
// ==========================================

app.get("/api/health", async (req, res) => {
    try {
        await db.query("SELECT 1");

        res.json({
            success: true,
            message: "MySQL connected successfully."
        });

    } catch (error) {
        console.error("Database health error:", error.message);

        res.status(500).json({
            success: false,
            message: "Database connection failed."
        });
    }
});

// ==========================================
// 4. Password Hash Function
// ==========================================

async function hashPassword(password) {
    const salt = randomBytes(16);

    const hash = await scryptAsync(
        password,
        salt,
        64
    );

    return `${salt.toString("hex")}:${hash.toString("hex")}`;
}

// ==========================================
// 5. Registration Validation
// ==========================================

function isValidRegistration(data) {
    return data &&
        typeof data.fullname === "string" &&
        data.fullname.trim().length > 0 &&
        data.fullname.trim().length <= 100 &&

        typeof data.fname === "string" &&
        data.fname.trim().length > 0 &&
        data.fname.trim().length <= 100 &&

        typeof data.email === "string" &&
        data.email.trim().length <= 254 &&
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(data.email.trim()) &&

        typeof data.phone === "string" &&
        /^[+0-9 ()-]{7,20}$/.test(data.phone.trim()) &&

        typeof data.address === "string" &&
        data.address.trim().length > 0 &&
        data.address.trim().length <= 1000 &&

        typeof data.password === "string" &&
        data.password.length >= 12 &&
        data.password.length <= 128 &&
        /[A-Z]/.test(data.password) &&
        /[a-z]/.test(data.password) &&
        /[0-9]/.test(data.password) &&
        /[^A-Za-z0-9]/.test(data.password);
}

// ==========================================
// 6. User Registration
// ==========================================

app.post("/api/register", async (req, res) => {
    const data = req.body;

    if (!isValidRegistration(data)) {
        return res.status(400).json({
            success: false,
            message: "Please provide valid details and a strong password."
        });
    }

    try {
        // Securely hash password
        const storedHash = await hashPassword(data.password);

        const jobTitle =
            typeof data.jobTitle === "string"
                ? data.jobTitle.trim().slice(0, 100)
                : null;

        const organization =
            typeof data.organization === "string"
                ? data.organization.trim().slice(0, 150)
                : null;

        await db.execute(
            `INSERT INTO users
            (
                fullname,
                father_name,
                email,
                phone,
                job_title,
                organization,
                address,
                password_hash
            )
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [
                data.fullname.trim(),
                data.fname.trim(),
                data.email.trim().toLowerCase(),
                data.phone.trim(),
                jobTitle || null,
                organization || null,
                data.address.trim(),
                storedHash
            ]
        );

        // Save registration activity
        await db.execute(
            `INSERT INTO activity (event)
             VALUES (?)`,
            ["registration_demo"]
        );

        res.status(201).json({
            success: true,
            message: "Account created successfully."
        });

    } catch (error) {
        if (error.code === "ER_DUP_ENTRY") {
            return res.status(409).json({
                success: false,
                message: "An account with this email already exists."
            });
        }

        console.error("Registration error:", error.message);

        res.status(500).json({
            success: false,
            message: "Could not save registration."
        });
    }
});

// ==========================================
// 7. User Login
// ==========================================

app.post("/api/login", async (req, res) => {
    const email =
        typeof req.body?.email === "string"
            ? req.body.email.trim().toLowerCase()
            : "";

    const password =
        typeof req.body?.password === "string"
            ? req.body.password
            : "";

    if (
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ||
        email.length > 254 ||
        password.length === 0 ||
        password.length > 128
    ) {
        return res.status(400).json({
            success: false,
            message: "Please enter a valid email and password."
        });
    }

    try {
        const [users] = await db.execute(
            `SELECT id, password_hash
             FROM users
             WHERE email = ?
             LIMIT 1`,
            [email]
        );

        if (users.length === 0) {
            return res.status(401).json({
                success: false,
                message: "Email or password is incorrect."
            });
        }

        const user = users[0];

        const [saltHex, hashHex] =
            user.password_hash.split(":");

        if (
            !/^[a-f0-9]{32}$/i.test(saltHex || "") ||
            !/^[a-f0-9]{128}$/i.test(hashHex || "")
        ) {
            throw new Error("Invalid stored password hash.");
        }

        const calculatedHash = await scryptAsync(
            password,
            Buffer.from(saltHex, "hex"),
            64
        );

        const savedHash = Buffer.from(hashHex, "hex");

        if (!timingSafeEqual(calculatedHash, savedHash)) {
            return res.status(401).json({
                success: false,
                message: "Email or password is incorrect."
            });
        }

        // Save login history
        await db.execute(
            `INSERT INTO login_events (user_id)
             VALUES (?)`,
            [user.id]
        );

        // Save login activity
        await db.execute(
            `INSERT INTO activity (event)
             VALUES (?)`,
            ["login_demo"]
        );

        res.json({
            success: true,
            message: "Login successful."
        });

    } catch (error) {
        console.error("Login error:", error.message);

        res.status(500).json({
            success: false,
            message: "Could not complete sign in."
        });
    }
});

// ==========================================
// 8. Demo Profile Registration
// ==========================================

app.post("/api/demo-profile", async (req, res) => {
    const { jobTitle, organization } = req.body || {};

    const allowedJobs = [
        "IT Student",
        "Test Developer",
        "Demo Engineer"
    ];

    const allowedOrganizations = [
        "Training Lab",
        "Demo Company",
        "Test Organization"
    ];

    if (
        !allowedJobs.includes(jobTitle) ||
        !allowedOrganizations.includes(organization)
    ) {
        return res.status(400).json({
            success: false,
            message: "Please use fictional test information."
        });
    }

    try {
        await db.execute(
            `INSERT INTO demo_profiles
            (job_title, organization)
            VALUES (?, ?)`,
            [jobTitle, organization]
        );

        res.status(201).json({
            success: true,
            message: "Demo profile saved successfully."
        });

    } catch (error) {
        console.error("Demo profile error:", error.message);

        res.status(500).json({
            success: false,
            message: "Could not save demo profile."
        });
    }
});

// ==========================================
// 9. Activity Tracking
// ==========================================

app.post("/api/activity", async (req, res) => {
    const allowedEvents = [
        "registration_demo",
        "login_demo",
        "offer_claimed"
    ];

    const event = req.body?.event;

    if (!allowedEvents.includes(event)) {
        return res.status(400).json({
            success: false,
            message: "Invalid activity."
        });
    }

    try {
        await db.execute(
            `INSERT INTO activity (event)
             VALUES (?)`,
            [event]
        );

        res.json({
            success: true,
            message: "Activity saved successfully."
        });

    } catch (error) {
        console.error("Activity error:", error.message);

        res.status(500).json({
            success: false,
            message: "Could not save activity."
        });
    }
});

// ==========================================
// 10. Handle Invalid JSON
// ==========================================

app.use((error, req, res, next) => {
    if (error instanceof SyntaxError && error.status === 400) {
        return res.status(400).json({
            success: false,
            message: "Invalid JSON data."
        });
    }

    next(error);
});

// ==========================================
// 11. Start Server
// ==========================================

async function startServer() {
    try {
        await db.query("SELECT 1");

        app.listen(PORT, HOST, () => {
            console.log("==============================");
            console.log("MySQL connected successfully.");
            console.log("Server running successfully.");
            console.log(`Local URL: http://localhost:${PORT}`);
            console.log(`LAN access: http://YOUR-IP:${PORT}`);
            console.log("==============================");
        });

    } catch (error) {
        console.error(
            "MySQL connection failed:",
            error.message
        );

        process.exit(1);
    }
}

startServer();
