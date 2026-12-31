const express = require("express");
const app = express();
require("dotenv").config();

// Only show environment variable debug info in development
if (process.env.NODE_ENV !== 'production') {
  // Debug environment variables
  console.log("=== ENVIRONMENT VARIABLES ===");
  console.log("EMAIL_USER:", process.env.EMAIL_USER ? "SET" : "NOT SET");
  console.log("EMAIL_PASSWORD:", process.env.EMAIL_PASSWORD ? "SET" : "NOT SET");
  console.log("TWILIO_ACCOUNT_SID:", process.env.TWILIO_ACCOUNT_SID ? "SET" : "NOT SET");
  console.log("TWILIO_AUTH_TOKEN:", process.env.TWILIO_AUTH_TOKEN ? "SET" : "NOT SET");
  console.log("TWILIO_PHONE_NUMBER:", process.env.TWILIO_PHONE_NUMBER ? "SET" : "NOT SET");
  console.log("============================");
}

const dbConfig = require("./config/dbConfig");
const cors = require("cors");
const path = require("path");
const { startReminderService } = require("./utils/appointmentReminder");
const { startNotificationCleanupService } = require("./utils/notificationCleanup");

// Enable CORS for all routes with specific configuration
app.use(cors({
  origin: ["http://localhost:3000", "http://localhost:3002", "http://localhost:5001", "http://127.0.0.1:3000"],
  credentials: true,
  methods: ["GET", "POST", "PUT", "DELETE", "OPTIONS"],
  allowedHeaders: ["Origin", "X-Requested-With", "Content-Type", "Accept", "Authorization"],
  exposedHeaders: ["Authorization"]
}));

app.use(express.json());
app.use(express.urlencoded({ extended: true })); // Add this for form data parsing

// Serve static files from uploads directory
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

const userRoute = require("./routes/userRoute");
const adminRoute = require("./routes/adminRoute");
const doctorRoute = require("./routes/doctorsRoute");

app.use("/api/user", userRoute);
app.use("/api/admin", adminRoute);
app.use("/api/doctor", doctorRoute);

// Only serve static files for production AFTER API routes
if (process.env.NODE_ENV === "production") {
  app.use("/", express.static("client/build"));

  app.get("*", (req, res) => {
    // Don't serve static files for API routes
    if (req.path.startsWith('/api/')) {
      return;
    }
    res.sendFile(path.resolve(__dirname, "client/build/index.html"));
  });
}

const port = process.env.PORT || 5001;

app.get("/", (req, res) => res.send("Hello World!"));

// Health check endpoint
app.get("/health", (req, res) => {
  res.status(200).json({
    status: "OK",
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
    message: "Server is running properly"
  });
});

// Test email endpoint
app.get("/test-email", async (req, res) => {
  try {
    const { sendResetTokenEmail } = require("./utils/emailService");
    console.log("Testing email functionality...");
    const result = await sendResetTokenEmail(
      process.env.EMAIL_USER, 
      "Test User", 
      "123456"
    );
    console.log("Test email result:", result);
    res.json({ success: result.success, message: result.error || "Email sent successfully" });
  } catch (error) {
    console.error("Test email error:", error);
    res.status(500).json({ success: false, error: error.message });
  }
});

// Test combined doctor application endpoint
app.get("/test-combined", (req, res) => {
  res.status(200).json({
    status: "OK",
    message: "Combined doctor application endpoint is accessible"
  });
});

// Test API routes
app.get("/api/test", (req, res) => {
  res.status(200).json({
    status: "OK",
    message: "API routes are accessible"
  });
});

app.listen(port, () => {
  console.log(`Node Express Server Started at ${port}!`);
  
  // Start the appointment reminder service
  startReminderService();
  
  // Start the notification cleanup service
  startNotificationCleanupService();
});