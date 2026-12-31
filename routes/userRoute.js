const express = require("express");
const router = require("express").Router();
const User = require("../models/userModel");
const Doctor = require("../models/doctorModel");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const authMiddleware = require("../middlewares/authMiddleware");
const Appointment = require("../models/appointmentModel");
const moment = require("moment");
const multer = require("multer");
const path = require("path");
const { sendResetTokenEmail, sendResetTokenSMS } = require("../utils/emailService");
const { isStandardAppointmentSlot } = require("../utils/appointmentSlots");

// Configure multer for file uploads
const storage = multer.diskStorage({
  destination: function (req, file, cb) {
    cb(null, "uploads/");
  },
  filename: function (req, file, cb) {
    cb(null, Date.now() + "-" + file.originalname);
  },
});

const upload = multer({
  storage: storage,
  fileFilter: function (req, file, cb) {
    // Accept images only
    if (!file.originalname.match(/\.(jpg|JPG|jpeg|JPEG|png|PNG|pdf|PDF)$/)) {
      req.fileValidationError = "Only image and PDF files are allowed!";
      return cb(new Error("Only image and PDF files are allowed!"), false);
    }
    cb(null, true);
  },
});

router.post("/register", async (req, res) => {
  try {
    // Validate required fields
    if (!req.body.name || !req.body.email || !req.body.password) {
      return res.status(400).send({ 
        message: "Name, email, and password are required", 
        success: false 
      });
    }
    
    // Validate age
    if (req.body.age === undefined || req.body.age === null || req.body.age <= 0) {
      return res.status(400).send({ 
        message: "Please enter a valid positive age", 
        success: false 
      });
    }
    
    // Validate phone number
    const phoneRegex = /^[0-9]{10,15}$/;
    if (!req.body.phoneNumber || !phoneRegex.test(req.body.phoneNumber)) {
      return res.status(400).send({ 
        message: "Please enter a valid phone number (10-15 digits)", 
        success: false 
      });
    }
    
    // Validate gender
    if (!req.body.gender) {
      return res.status(400).send({ 
        message: "Please select your gender", 
        success: false 
      });
    }
    
    const userExists = await User.findOne({ email: req.body.email });
    if (userExists) {
      return res
        .status(200)
        .send({ message: "User already exists", success: false });
    }
    
    const password = req.body.password;
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);
    
    // Create user with combined name field
    const newuserData = {
      ...req.body,
      password: hashedPassword
    };
    
    const newuser = new User(newuserData);
    await newuser.save();
    
    res
      .status(200)
      .send({ message: "User created successfully", success: true });
  } catch (error) {
    res
      .status(500)
      .send({ 
        message: "Error creating user", 
        success: false, 
        error: error.message 
      });
  }
});

router.post("/login", async (req, res) => {
  try {
    const user = await User.findOne({ email: req.body.email });
    if (!user) {
      return res
        .status(200)
        .send({ message: "User does not exist", success: false });
    }
    const isMatch = await bcrypt.compare(req.body.password, user.password);
    if (!isMatch) {
      return res
        .status(200)
        .send({ message: "Password is incorrect", success: false });
    } else {
      const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET || "your-secret-key-here-please-change-this-in-production", {
        expiresIn: "1d",
      });
      
      res
        .status(200)
        .send({ message: "Login successful", success: true, data: token });
    }
  } catch (error) {
    console.log(error);
    res
      .status(500)
      .send({ message: "Error logging in", success: false, error });
  }
});

// Forgot Password - Generate reset token
router.post("/forgot-password", async (req, res) => {
  try {
    const { email } = req.body;
    
    if (!email) {
      return res.status(400).send({
        message: "Email is required",
        success: false,
      });
    }
    
    const user = await User.findOne({ email });
    if (!user) {
      // For security, don't reveal if user exists
      return res.status(200).send({
        message: "If this email exists, a reset code has been sent to your email",
        success: true,
      });
    }
    
    // Generate a simple 6-digit reset token
    const resetToken = Math.floor(100000 + Math.random() * 900000).toString();
    
    // Store token in database with expiry time
    user.resetToken = resetToken;
    user.resetTokenExpiry = Date.now() + 3600000; // 1 hour
    await user.save();
    
    // Send email with reset token
    const emailResult = await sendResetTokenEmail(user.email, user.name, resetToken);
    
    // Send SMS with reset token (if phone number is available)
    let smsResult = { success: false };
    if (user.phoneNumber) {
      smsResult = await sendResetTokenSMS(user.phoneNumber, user.name, resetToken);
    }
    
    if (emailResult.success || smsResult.success) {
      const methods = [];
      if (emailResult.success) {
        methods.push("email");
      }
      if (smsResult.success) {
        methods.push("mobile");
      }
      
      res.status(200).send({
        message: `A 6-digit reset code has been sent to your ${methods.join(" and ")}. Please check your ${methods.join(" and ")}.`,
        success: true,
      });
    } else {
      // Still return success to user but log the error
      res.status(200).send({
        message: "Reset code generated. Note: Notification service may be unavailable.",
        success: true,
      });
    }
  } catch (error) {
    res.status(500).send({
      message: "Error processing request",
      success: false,
      error: error.message,
    });
  }
});

// Reset Password
router.post("/reset-password", async (req, res) => {
  try {
    const { email, resetToken, newPassword } = req.body;
    
    if (!email || !resetToken || !newPassword) {
      return res.status(400).send({
        message: "Email, reset token, and new password are required",
        success: false,
      });
    }
    
    const user = await User.findOne({ email });
    if (!user) {
      return res.status(404).send({
        message: "User not found",
        success: false,
      });
    }
    
    // Verify reset token
    if (user.resetToken !== resetToken) {
      return res.status(400).send({
        message: "Invalid reset code",
        success: false,
      });
    }
    
    // Check if token is expired
    if (user.resetTokenExpiry && Date.now() > user.resetTokenExpiry) {
      return res.status(400).send({
        message: "Reset code has expired. Please request a new one.",
        success: false,
      });
    }
    
    // Hash new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);
    
    // Update password and clear reset token
    user.password = hashedPassword;
    user.resetToken = undefined;
    user.resetTokenExpiry = undefined;
    await user.save();
    
    res.status(200).send({
      message: "Password reset successfully. You can now login with your new password.",
      success: true,
    });
  } catch (error) {
    res.status(500).send({
      message: "Error resetting password",
      success: false,
      error: error.message,
    });
  }
});

router.post("/get-user-info-by-id", authMiddleware, async (req, res) => {
  try {
    // Use userId from authMiddleware or from request body
    const userId = req.userId || req.body.userId;
    
    if (!userId) {
      return res.status(400).send({
        message: "User ID is required",
        success: false,
      });
    }
    
    const user = await User.findOne({ _id: userId });
    
    if (!user) {
      return res.status(200).send({ 
        message: "User does not exist", 
        success: false 
      });
    }
    
    // Remove password before sending
    user.password = undefined;
    
    res.status(200).send({
      success: true,
      data: user,
    });
  } catch (error) {
    res.status(500).send({ 
      message: "Error getting user info", 
      success: false, 
      error: error.message 
    });
  }
});

router.post("/apply-doctor-account", authMiddleware, upload.fields([
  { name: 'photo', maxCount: 1 },
  { name: 'mbbsCertificate', maxCount: 1 },
  { name: 'internshipCertificate', maxCount: 1 }
]), async (req, res) => {
  try {
    // Check for file validation errors
    if (req.fileValidationError) {
      return res.status(400).send({
        message: req.fileValidationError,
        success: false,
      });
    }
    
    // Validate required files
    if (!req.files || !req.files.photo || !req.files.mbbsCertificate || !req.files.internshipCertificate) {
      return res.status(400).send({
        message: "Please upload all required documents (photo, MBBS certificate, and internship certificate)",
        success: false,
      });
    }
    
    // Validate required doctor fields
    if (!req.body.firstName || !req.body.lastName || !req.body.phoneNumber || 
        !req.body.address || !req.body.medicalCollege || !req.body.graduationYear ||
        !req.body.specialization || req.body.experience === undefined || 
        req.body.feePerConsultation === undefined || !req.body.morningShift || !req.body.afternoonShift) {
      return res.status(400).send({
        message: "All doctor application fields are required",
        success: false,
      });
    }
    
    // Get file paths from uploaded files
    const photoPath = req.files.photo[0].path;
    const mbbsCertificatePath = req.files.mbbsCertificate[0].path;
    const internshipCertificatePath = req.files.internshipCertificate[0].path;

    // Ensure userId is available (prioritize req.userId from authMiddleware)
    const userId = req.userId || req.body.userId;
    if (!userId) {
      return res.status(400).send({
        message: "User ID not found in request. Please ensure you are logged in.",
        success: false,
      });
    }

    // Parse morning shift if it's a JSON string
    let morningShift = req.body.morningShift;
    if (typeof morningShift === 'string') {
      try {
        morningShift = JSON.parse(morningShift);
      } catch (e) {
        console.log("Error parsing morning shift:", e);
      }
    }
    
    // Parse afternoon shift if it's a JSON string
    let afternoonShift = req.body.afternoonShift;
    if (typeof afternoonShift === 'string') {
      try {
        afternoonShift = JSON.parse(afternoonShift);
      } catch (e) {
        console.log("Error parsing afternoon shift:", e);
      }
    }

    // Create new doctor with file paths
    const newdoctor = new Doctor({
      userId: userId, // Use the validated userId
      firstName: req.body.firstName,
      lastName: req.body.lastName,
      phoneNumber: req.body.phoneNumber,
      address: req.body.address,
      medicalCollege: req.body.medicalCollege,
      graduationYear: parseInt(req.body.graduationYear),
      photo: photoPath,
      mbbsCertificate: mbbsCertificatePath,
      internshipCertificate: internshipCertificatePath,
      specialization: req.body.specialization,
      experience: parseInt(req.body.experience),
      feePerConsultation: parseInt(req.body.feePerConsultation),
      morningShift: morningShift,
      afternoonShift: afternoonShift,
      clinicName: req.body.clinicName || '', // Add clinicName field
      status: "pending"
    });
    
    await newdoctor.save();
    
    // Don't set user as doctor immediately when they apply
    // This will be done when admin approves the application
    /*
    const user = await User.findById(userId);
    if (user) {
      user.isDoctor = true;
      // Update user password if provided
      if (req.body.password) {
        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(req.body.password, salt);
        user.password = hashedPassword;
      }
      await user.save();
    }
    */
    
    const adminUser = await User.findOne({ isAdmin: true });

    if (adminUser) {
      const unseenNotifications = adminUser.unseenNotifications;
      unseenNotifications.push({
        type: "new-doctor-request",
        message: newdoctor.firstName + " " + newdoctor.lastName + " has applied for a doctor account",
        data: {
          doctorId: newdoctor._id,
          name: newdoctor.firstName + " " + newdoctor.lastName,
        },
        onClickPath: "/admin/dashboard",
        createdAt: new Date()
      });
      await User.findByIdAndUpdate(adminUser._id, { unseenNotifications });
    }

    // Send doctor application notification only to the applicant
    const applicantUser = await User.findById(userId);
    if (applicantUser && applicantUser._id.toString() !== adminUser._id.toString()) {
      applicantUser.unseenNotifications = applicantUser.unseenNotifications || [];
      applicantUser.unseenNotifications.push({
        type: "new-doctor-request-submitted",
        message: "Your doctor account application has been submitted successfully. Please wait for admin approval.",
        onClickPath: "/notifications",
        createdAt: new Date()
      });
      await applicantUser.save();
    }
    res.status(200).send({
      success: true,
      message: "Doctor account applied successfully",
    });
  } catch (error) {
    res.status(500).send({
      message: "Error applying doctor account: " + error.message,
      success: false,
      error: error.message,
    });
  }
});

router.get("/test", (req, res) => {
  res.status(200).send({ 
    message: "User routes are working", 
    success: true 
  });
});

// Test route for apply-doctor-combined endpoint
router.get("/apply-doctor-combined", (req, res) => {
  res.status(200).send({ 
    message: "Apply doctor combined endpoint is accessible", 
    success: true 
  });
});

// Combined Doctor Application - Register user and apply as doctor in one step
router.post("/apply-doctor-combined", upload.fields([
  { name: 'photo', maxCount: 1 },
  { name: 'mbbsCertificate', maxCount: 1 },
  { name: 'internshipCertificate', maxCount: 1 }
]), async (req, res) => {
  try {
    // Validate required user fields
    if (!req.body.firstName || !req.body.lastName || !req.body.email || !req.body.password) {
      return res.status(400).send({ 
        message: "First name, last name, email, and password are required", 
        success: false 
      });
    }
    
    // Validate age
    if (req.body.age === undefined || req.body.age === null || req.body.age <= 0) {
      return res.status(400).send({ 
        message: "Please enter a valid positive age", 
        success: false 
      });
    }
    
    // Validate phone number
    const phoneRegex = /^[0-9]{10,15}$/;
    if (!req.body.phoneNumber || !phoneRegex.test(req.body.phoneNumber)) {
      return res.status(400).send({ 
        message: "Please enter a valid phone number (10-15 digits)", 
        success: false 
      });
    }
    
    // Validate gender
    if (!req.body.gender) {
      return res.status(400).send({ 
        message: "Please select your gender", 
        success: false 
      });
    }
    
    // Validate required doctor fields
    if (!req.body.address || !req.body.medicalCollege || !req.body.graduationYear || 
        !req.body.specialization || req.body.experience === undefined || 
        req.body.feePerConsultation === undefined || !req.body.morningShift || !req.body.afternoonShift) {
      return res.status(400).send({ 
        message: "All doctor application fields are required", 
        success: false 
      });
    }
    
    // Validate morning shift format
    let parsedMorningShift;
    try {
      parsedMorningShift = JSON.parse(req.body.morningShift);
      if (!Array.isArray(parsedMorningShift) || parsedMorningShift.length !== 2) {
        return res.status(400).send({ 
          message: "Invalid morning shift format", 
          success: false 
        });
      }
    } catch (error) {
      return res.status(400).send({ 
          message: "Invalid morning shift format", 
          success: false 
      });
    }
    
    // Validate afternoon shift format
    let parsedAfternoonShift;
    try {
      parsedAfternoonShift = JSON.parse(req.body.afternoonShift);
      if (!Array.isArray(parsedAfternoonShift) || parsedAfternoonShift.length !== 2) {
        return res.status(400).send({ 
          message: "Invalid afternoon shift format", 
          success: false 
        });
      }
    } catch (error) {
      return res.status(400).send({ 
          message: "Invalid afternoon shift format", 
          success: false 
      });
    }
    
    // Check if user already exists
    const userExists = await User.findOne({ email: req.body.email });
    if (userExists) {
      return res.status(400).send({ 
        message: "User with this email already exists", 
        success: false 
      });
    }
    
    // Validate required files
    if (!req.files || !req.files.photo || !req.files.mbbsCertificate || !req.files.internshipCertificate) {
      return res.status(400).send({ 
        message: "All required documents must be uploaded", 
        success: false 
      });
    }
    
    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(req.body.password, salt);
    
    // Create user
    const userData = {
      firstName: req.body.firstName,
      lastName: req.body.lastName,
      name: req.body.firstName + " " + req.body.lastName,
      email: req.body.email,
      phoneNumber: req.body.phoneNumber,
      age: parseInt(req.body.age),
      gender: req.body.gender,
      password: hashedPassword,
      isDoctor: true // Set as doctor immediately
    };
    
    const user = new User(userData);
    await user.save();

    // Create doctor application
    const doctorData = {
      userId: user._id,
      firstName: req.body.firstName,
      lastName: req.body.lastName,
      phoneNumber: req.body.phoneNumber,
      address: req.body.address,
      medicalCollege: req.body.medicalCollege,
      graduationYear: req.body.graduationYear,
      specialization: req.body.specialization,
      experience: parseInt(req.body.experience),
      feePerConsultation: parseInt(req.body.feePerConsultation),
      morningShift: parsedMorningShift,
      afternoonShift: parsedAfternoonShift,
      clinicName: req.body.clinicName || '', // Add clinicName field
      status: "pending",
      photo: req.files.photo[0].path,
      mbbsCertificate: req.files.mbbsCertificate[0].path,
      internshipCertificate: req.files.internshipCertificate[0].path
    };
    
    const newDoctor = new Doctor(doctorData);
    await newDoctor.save();
    
    // Send notification to admin
    const adminUser = await User.findOne({ isAdmin: true });
    if (adminUser) {
      const unseenNotifications = adminUser.unseenNotifications || [];
      unseenNotifications.push({
        type: "new-doctor-request",
        message: newDoctor.firstName + " " + newDoctor.lastName + " has applied for a doctor account",
        data: {
          doctorId: newDoctor._id,
          name: newDoctor.firstName + " " + newDoctor.lastName,
        },
        onClickPath: "/admin/dashboard",
        createdAt: new Date()
      });
      await User.findByIdAndUpdate(adminUser._id, { unseenNotifications });
    }
    
    // Send confirmation notification to the applicant only
    const applicantUser = await User.findById(user._id);
    if (applicantUser) {
      applicantUser.unseenNotifications = applicantUser.unseenNotifications || [];
      applicantUser.unseenNotifications.push({
        type: "new-doctor-request-submitted",
        message: "Your doctor account application has been submitted successfully. Please wait for admin approval.",
        onClickPath: "/notifications",
        createdAt: new Date()
      });
      await applicantUser.save();
    }
    
    res.status(200).send({ 
      message: "Account created and doctor application submitted successfully", 
      success: true 
    });
  } catch (error) {
    res.status(500).send({ 
      message: "Error processing doctor application: " + error.message, 
      success: false, 
      error: error.message 
    });
  }
});

router.post(
  "/mark-all-notifications-as-seen",
  authMiddleware,
  async (req, res) => {
    try {
      const user = await User.findOne({ _id: req.body.userId });
      const unseenNotifications = user.unseenNotifications;
      const seenNotifications = user.seenNotifications;
      seenNotifications.push(...unseenNotifications);
      user.unseenNotifications = [];
      user.seenNotifications = seenNotifications;
      const updatedUser = await user.save();
      updatedUser.password = undefined;
      res.status(200).send({
        success: true,
        message: "All notifications marked as seen",
        data: updatedUser,
      });
    } catch (error) {
      res.status(500).send({
        message: "Error applying doctor account",
        success: false,
        error,
      });
    }
  }
);

router.post("/delete-all-notifications", authMiddleware, async (req, res) => {
  try {
    const user = await User.findOne({ _id: req.body.userId });
    user.seenNotifications = [];
    user.unseenNotifications = [];
    const updatedUser = await user.save();
    updatedUser.password = undefined;
    res.status(200).send({
      success: true,
      message: "All notifications cleared",
      data: updatedUser,
    });
  } catch (error) {
    res.status(500).send({
      message: "Error applying doctor account",
      success: false,
      error,
    });
  }
});

router.post("/mark-notification-as-seen", authMiddleware, async (req, res) => {
  try {
    const userId = req.userId || req.body.userId;
    const { notificationId } = req.body;
    
    if (!notificationId) {
      return res.status(400).send({
        message: "Notification ID is required",
        success: false,
      });
    }

    const user = await User.findOne({ _id: userId });
    
    if (!user) {
      return res.status(404).send({
        message: "User not found",
        success: false,
      });
    }

    // Enhanced helper to match notification with better debugging
    const matchesId = (notification) => {
      if (!notification) return false;
      
      // Handle the new composite identifier format from frontend
      try {
        const frontendIdentifier = JSON.parse(notificationId);
        if (frontendIdentifier && typeof frontendIdentifier === 'object') {
          const messageMatch = notification.message === frontendIdentifier.message;
          const typeMatch = notification.type === frontendIdentifier.type;
          const createdAtMatch = (notification.createdAt && frontendIdentifier.createdAt && 
             new Date(notification.createdAt).getTime() === new Date(frontendIdentifier.createdAt).getTime());
          const idMatch = notification._id && frontendIdentifier._id && 
             notification._id.toString() === frontendIdentifier._id.toString();
             
          // Match if at least two of the three fields match (more robust than requiring all)
          const matchCount = (messageMatch ? 1 : 0) + (typeMatch ? 1 : 0) + (createdAtMatch ? 1 : 0) + (idMatch ? 1 : 0);
          const result = matchCount >= 2;
          return result;
        }
      } catch (e) {
        // Not a JSON identifier, continue with other matching methods
      }
      
      // Try exact match on _id if it exists
      if (notification._id) {
        const nIdStr = notification._id.toString();
        if (nIdStr === notificationId) {
          return true;
        }
      }
      
      // Try match on createdAt - handle both Date objects and strings
      if (notification.createdAt) {
        let createdAtStr;
        if (notification.createdAt instanceof Date) {
          createdAtStr = notification.createdAt.getTime().toString();
        } else if (typeof notification.createdAt === 'string') {
          // Try to parse as date first, then use as string
          const dateObj = new Date(notification.createdAt);
          if (dateObj.toString() !== 'Invalid Date') {
            createdAtStr = dateObj.getTime().toString();
          } else {
            createdAtStr = notification.createdAt;
          }
        } else {
          createdAtStr = notification.createdAt.toString();
        }
        
        // Compare with notificationId (which might be a timestamp string or original string)
        if (createdAtStr === notificationId) {
          return true;
        }
      }
      
      // Try exact match on message
      if (notification.message && notification.message === notificationId) {
        return true;
      }
      
      return false;
    };

    // Find and move notification from unseen to seen
    const notificationIndex = (user.unseenNotifications || []).findIndex(n => matchesId(n));
    
    if (notificationIndex !== -1) {
      const [notification] = user.unseenNotifications.splice(notificationIndex, 1);
      user.seenNotifications = (user.seenNotifications || []);
      user.seenNotifications.push(notification);
    }

    const updatedUser = await user.save();
    updatedUser.password = undefined;
    
    res.status(200).send({
      success: true,
      message: "Notification marked as seen",
      data: updatedUser,
    });
  } catch (error) {
    res.status(500).send({
      message: "Error marking notification as seen: " + error.message,
      success: false,
      error: error.message,
    });
  }
});

router.get("/get-all-approved-doctors", authMiddleware, async (req, res) => {
  try {
    const doctors = await Doctor.find({ status: "approved" });
    
    res.status(200).send({
      message: "Approved doctors fetched successfully",
      success: true,
      data: doctors,
    });
  } catch (error) {
    res.status(500).send({
      message: "Error fetching approved doctors",
      success: false,
      error,
    });
  }
});

router.post("/book-appointment", authMiddleware, async (req, res) => {
  try {
    const bookingUserId = req.userId || req.body.userId;

    // Validate required fields
    if (!req.body.doctorId || !bookingUserId) {
      return res.status(400).send({
        message: "Doctor ID and User ID are required",
        success: false,
      });
    }
    
    if (!req.body.date || !req.body.time) {
      return res.status(400).send({
        message: "Date and time are required",
        success: false,
      });
    }
    
    if (!req.body.symptoms || req.body.symptoms.length === 0) {
      return res.status(400).send({
        message: "Please select at least one symptom",
        success: false,
      });
    }
    
    // Validate that the appointment date is not in the past
    const appointmentDate = moment(req.body.date, "DD-MM-YYYY");
    const appointmentTime = moment(req.body.time, "HH:mm");
    const appointmentDateTime = moment(req.body.date + " " + req.body.time, "DD-MM-YYYY HH:mm");
    const currentDateTime = moment();
    
    if (!appointmentDate.isValid() || !appointmentTime.isValid()) {
      return res.status(400).send({
        message: "Invalid date or time format",
        success: false,
      });
    }
    
    if (appointmentDateTime.isBefore(currentDateTime)) {
      return res.status(400).send({
        message: "Cannot book appointments in the past. Please select a future date and time.",
        success: false,
      });
    }
    
    // Validate doctor exists and requested time uses the standard appointment schedule
    const doctorForBooking = await Doctor.findById(req.body.doctorId);
    
    if (!doctorForBooking) {
      return res.status(404).send({
        message: "Doctor not found",
        success: false,
      });
    }
    
    if (!isStandardAppointmentSlot(req.body.time)) {
      return res.status(400).send({
        message: "Please select a 15-minute appointment slot between 08:00 and 19:45",
        success: false,
      });
    }

    req.body.status = "pending";
    // Persist in the same string formats used by the client and doctor UI
    req.body.date = appointmentDate.format("DD-MM-YYYY");
    req.body.time = appointmentTime.format("HH:mm");
    
    // Create a properly structured appointment object
    const appointmentData = {
      userId: bookingUserId,
      doctorId: String(doctorForBooking._id),
      doctorInfo: {
        firstName: req.body.doctorInfo?.firstName || '',
        lastName: req.body.doctorInfo?.lastName || '',
        phoneNumber: req.body.doctorInfo?.phoneNumber || '',
        specialization: req.body.doctorInfo?.specialization || '',
        address: req.body.doctorInfo?.address || '',
        feePerConsultation: req.body.doctorInfo?.feePerConsultation || 0
      },
      userInfo: {
        name: req.body.userInfo?.name || '',
        email: req.body.userInfo?.email || '',
        phoneNumber: req.body.userInfo?.phoneNumber || ''
      },
      date: req.body.date,
      time: req.body.time,
      status: req.body.status,
      symptoms: req.body.symptoms || []
    };

    const conflictingAppointment = await Appointment.findOne({
      doctorId: String(doctorForBooking._id),
      date: appointmentData.date,
      time: appointmentData.time,
    });
    if (conflictingAppointment) {
      return res.status(409).send({
        message: "This appointment time has already been booked. Please select another time.",
        success: false,
      });
    }
    
    const newAppointment = new Appointment(appointmentData);
    await newAppointment.save();
    
    // Create symptoms list for notification
    const symptomsList = appointmentData.symptoms && appointmentData.symptoms.length > 0 
      ? appointmentData.symptoms.join(", ") 
      : "No symptoms specified";

    // Notify the account linked to the selected doctor record.
    let doctorNotified = false;
    try {
      const notification = {
        type: "new-appointment-request",
        message: "New appointment request from " + appointmentData.userInfo.name + ". Date: " + appointmentData.date + ", Time: " + appointmentData.time + ". Symptoms: " + symptomsList,
        data: {
          appointmentId: newAppointment._id.toString(),
          userName: appointmentData.userInfo.name,
          date: appointmentData.date,
          time: appointmentData.time
        },
        onClickPath: "/doctor/appointments",
        createdAt: new Date()
      };

      const notifiedDoctor = doctorForBooking.userId
        ? await User.findByIdAndUpdate(
            doctorForBooking.userId,
            { $push: { unseenNotifications: notification } },
            { new: false }
          )
        : null;
      doctorNotified = Boolean(notifiedDoctor);
    } catch (error) {
      console.error("Error saving doctor appointment notification:", error);
    }

    if (!doctorNotified) {
      console.error("Doctor notification was not saved for appointment:", newAppointment._id.toString());
    }

    // Notify admin
    const adminUser = await User.findOne({ isAdmin: true });
    if (adminUser) {
      // Ensure the notification object has all required fields
      const notification = {
        type: "new-appointment",
        message: ("New appointment booked by " + appointmentData.userInfo.name + " with Dr. " + (appointmentData.doctorInfo?.firstName || "") + " " + (appointmentData.doctorInfo?.lastName || "") + ". Date: " + appointmentData.date + ", Time: " + appointmentData.time + ". Symptoms: " + symptomsList).trim(),
        onClickPath: "/admin/dashboard",
        createdAt: new Date()
      };
      
      // Add to unseen notifications
      adminUser.unseenNotifications = adminUser.unseenNotifications || [];
      adminUser.unseenNotifications.push(notification);
      
      try {
        await adminUser.save();
      } catch (saveError) {
        console.error("Error saving admin notification:", saveError);
      }
    }

    // Notify booking user (confirmation)
    try {
      const bookingUser = await User.findById(appointmentData.userId);
      if (bookingUser) {
        // Ensure the notification object has all required fields
        const notification = {
          type: "appointment-booked",
          message: "Your appointment with Dr. " + (appointmentData.doctorInfo?.firstName || "") + " " + (appointmentData.doctorInfo?.lastName || "") + " has been booked successfully. Date: " + appointmentData.date + ", Time: " + appointmentData.time + ". Symptoms: " + symptomsList,
          onClickPath: "/appointments",
          createdAt: new Date()
        };
        
        // Add to unseen notifications
        bookingUser.unseenNotifications = bookingUser.unseenNotifications || [];
        bookingUser.unseenNotifications.push(notification);
        
        try {
          await bookingUser.save();
        } catch (saveError) {
          console.error("Error saving booking user notification:", saveError);
        }
      }
    } catch (error) {
      console.log("Error sending notification to booking user:", error);
    }

    res.status(200).send({
      message: "Appointment booked successfully",
      success: true,
      data: {
        appointmentId: newAppointment._id.toString(),
        doctorNotified,
      },
    });
  } catch (error) {
    res.status(500).send({
      message: error.message || "Error booking appointment",
      success: false,
      error: error.message || error,
    });
  }
});

router.post("/check-booking-avilability", authMiddleware, async (req, res) => {
  try {
    // Validate that the appointment date is not in the past
    const appointmentDateTime = moment(req.body.date + " " + req.body.time, "DD-MM-YYYY HH:mm");
    const currentDateTime = moment();

    if (!appointmentDateTime.isValid() || !isStandardAppointmentSlot(req.body.time)) {
      return res.status(400).send({
        message: "Please select a valid 15-minute appointment slot between 08:00 and 19:45",
        success: false,
      });
    }
    
    if (appointmentDateTime.isBefore(currentDateTime)) {
      return res.status(400).send({
        message: "Cannot check availability for past dates. Please select a future date and time.",
        success: false,
      });
    }
    const doctorForBooking = await Doctor.findById(req.body.doctorId);
    
    if (!doctorForBooking) {
      return res.status(404).send({
        message: "Doctor not found",
        success: false,
      });
    }
    
    const requestedTime = moment(req.body.time, "HH:mm");
    const doctorId = req.body.doctorId;
    const dateStr = moment(req.body.date, "DD-MM-YYYY").format("DD-MM-YYYY");
    
    // Conflict check: exact slot matching by time for same date
    const sameDayAppointments = await Appointment.find({ doctorId: doctorId, date: dateStr });
    const conflict = sameDayAppointments.some(a => a.time === requestedTime.format("HH:mm"));

    if (conflict) {
      return res.status(200).send({
        message: "Appointments not available",
        success: false,
      });
    } else {
      return res.status(200).send({
        message: "Appointments available",
        success: true,
      });
    }
  } catch (error) {
    res.status(500).send({
      message: "Error checking appointment availability",
      success: false,
      error: error.message || error,
    });
  }
});

router.get("/get-appointments-by-user-id", authMiddleware, async (req, res) => {
  try {
    // Use userId from authMiddleware (req.userId) instead of req.body.userId for GET requests
    const userId = req.userId;
    
    if (!userId) {
      return res.status(400).send({
        message: "User ID is required",
        success: false,
      });
    }
    
    const appointments = await Appointment.find({ userId: userId });
    res.status(200).send({
      message: "Appointments fetched successfully",
      success: true,
      data: appointments,
    });
  } catch (error) {
    res.status(500).send({
      message: "Error fetching appointments",
      success: false,
      error: error.message || error,
    });
  }
});

// Add search doctors by specialization endpoint
router.post("/search-doctors-by-specialization", authMiddleware, async (req, res) => {
  try {
    const { specialization } = req.body;
      
    // Sanitize specialization term to escape special regex characters
    const sanitizedSpecialization = specialization.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&");
      
    // Search for doctors by specialization (include both approved and pending doctors for better results)
    const doctors = await Doctor.find({
      specialization: { $regex: sanitizedSpecialization, $options: "i" }
    });
      
    res.status(200).send({
      success: true,
      message: doctors.length > 0 ? "Doctors found" : "No doctors found",
      data: doctors,
    });
  } catch (error) {
    res.status(500).send({
      message: "Error searching doctors by specialization",
      success: false,
      error,
    });
  }
});

// Add search doctors endpoint
router.post("/search-doctors", authMiddleware, async (req, res) => {
  try {
    const { searchTerm } = req.body;
      
    // Sanitize search term to escape special regex characters
    const sanitizedSearchTerm = searchTerm.replace(/[-\/\\^$*+?.()|[\]{}]/g, "\\$&");
      
    // Search for doctors by name (firstName or lastName) - include all statuses for better results
    const doctors = await Doctor.find({
      $or: [
        { firstName: { $regex: sanitizedSearchTerm, $options: "i" } },
        { lastName: { $regex: sanitizedSearchTerm, $options: "i" } }
      ]
    });
      
    res.status(200).send({
      success: true,
      message: doctors.length > 0 ? "Doctors found" : "No doctors found",
      data: doctors,
    });
  } catch (error) {
    res.status(500).send({
      message: "Error searching doctors",
      success: false,
      error,
    });
  }
});

router.post("/update-user-profile", authMiddleware, async (req, res) => {
  try {
    const { userId, name, phoneNumber, address } = req.body;
    
    // Validate required fields
    if (!userId || !name || !phoneNumber || !address) {
      return res.status(400).send({
        message: "All fields are required",
        success: false,
      });
    }

    // Update user profile
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      {
        name,
        phoneNumber,
        address,
      },
      { new: true, runValidators: true }
    );

    if (!updatedUser) {
      return res.status(404).send({
        message: "User not found",
        success: false,
      });
    }

    res.status(200).send({
      message: "Profile updated successfully",
      success: true,
      data: updatedUser,
    });
  } catch (error) {
    res.status(500).send({
      message: "Error updating profile",
      success: false,
      error,
    });
  }
});

router.post("/upload-profile-photo", authMiddleware, upload.single('photo'), async (req, res) => {
  try {
    const { userId } = req.body;
    
    if (!userId) {
      return res.status(400).send({
        message: "User ID is required",
        success: false,
      });
    }

    if (!req.file) {
      return res.status(400).send({
        message: "No photo uploaded",
        success: false,
      });
    }

    // Update user profile with new photo
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      {
        photo: req.file.path,
      },
      { new: true, runValidators: true }
    );

    if (!updatedUser) {
      return res.status(404).send({
        message: "Profile photo updated successfully",
        success: true,
        data: updatedUser,
      });
    }

    res.status(200).send({
      message: "Profile photo updated successfully",
      success: true,
      data: updatedUser,
    });
  } catch (error) {
    res.status(500).send({
      message: "Error uploading profile photo",
      success: false,
      error,
    });
  }
});

router.post("/delete-notification", authMiddleware, async (req, res) => {
  try {
    const userId = req.userId || req.body.userId;
    const { notificationId } = req.body;
    
    if (!notificationId) {
      return res.status(400).send({
        message: "Notification ID is required",
        success: false,
      });
    }

    const user = await User.findOne({ _id: userId });
    
    if (!user) {
      return res.status(404).send({
        message: "User not found",
        success: false,
      });
    }

    // Enhanced helper to match notification with better debugging
    const matchesId = (notification) => {
      if (!notification) return false;
      
      // Handle the new composite identifier format from frontend
      try {
        const frontendIdentifier = JSON.parse(notificationId);
        if (frontendIdentifier && typeof frontendIdentifier === 'object') {
          const messageMatch = notification.message === frontendIdentifier.message;
          const typeMatch = notification.type === frontendIdentifier.type;
          const createdAtMatch = (notification.createdAt && frontendIdentifier.createdAt && 
             new Date(notification.createdAt).getTime() === new Date(frontendIdentifier.createdAt).getTime());
          const idMatch = notification._id && frontendIdentifier._id && 
             notification._id.toString() === frontendIdentifier._id.toString();
             
          // Match if at least two of the three fields match (more robust than requiring all)
          const matchCount = (messageMatch ? 1 : 0) + (typeMatch ? 1 : 0) + (createdAtMatch ? 1 : 0) + (idMatch ? 1 : 0);
          const result = matchCount >= 2;
          return result;
        }
      } catch (e) {
        // Not a JSON identifier, continue with other matching methods
      }
      
      // Try exact match on _id if it exists
      if (notification._id) {
        const nIdStr = notification._id.toString();
        if (nIdStr === notificationId) {
          return true;
        }
      }
      
      // Try match on createdAt - handle both Date objects and strings
      if (notification.createdAt) {
        let createdAtStr;
        if (notification.createdAt instanceof Date) {
          createdAtStr = notification.createdAt.getTime().toString();
        } else if (typeof notification.createdAt === 'string') {
          // Try to parse as date first, then use as string
          const dateObj = new Date(notification.createdAt);
          if (dateObj.toString() !== 'Invalid Date') {
            createdAtStr = dateObj.getTime().toString();
          } else {
            createdAtStr = notification.createdAt;
          }
        } else {
          createdAtStr = notification.createdAt.toString();
        }
        
        // Compare with notificationId (which might be a timestamp string or original string)
        if (createdAtStr === notificationId) {
          return true;
        }
      }
      
      // Try exact match on message
      if (notification.message && notification.message === notificationId) {
        return true;
      }
      
      return false;
    };

    // Remove notification from unseenNotifications
    const originalUnseenCount = user.unseenNotifications?.length || 0;
    user.unseenNotifications = (user.unseenNotifications || []).filter(n => {
      const shouldKeep = !matchesId(n);
      return shouldKeep;
    });
    const removedFromUnseen = originalUnseenCount - (user.unseenNotifications?.length || 0);
    
    // Remove notification from seenNotifications
    const originalSeenCount = user.seenNotifications?.length || 0;
    user.seenNotifications = (user.seenNotifications || []).filter(n => {
      const shouldKeep = !matchesId(n);
      return shouldKeep;
    });
    const removedFromSeen = originalSeenCount - (user.seenNotifications?.length || 0);
    
    const updatedUser = await user.save();
    updatedUser.password = undefined;
    
    res.status(200).send({
      success: true,
      message: "Notification deleted successfully",
      data: updatedUser,
    });
  } catch (error) {
    res.status(500).send({
      message: "Error deleting notification: " + error.message,
      success: false,
      error: error.message,
    });
  }
});

router.post("/remove-profile-photo", authMiddleware, async (req, res) => {
  try {
    const { userId } = req.body;
    
    if (!userId) {
      return res.status(400).send({
        message: "User ID is required",
        success: false,
      });
    }

    // Remove profile photo
    const updatedUser = await User.findByIdAndUpdate(
      userId,
      {
        photo: null,
      },
      { new: true, runValidators: true }
    );

    if (!updatedUser) {
      return res.status(404).send({
        message: "User not found",
        success: false,
      });
    }

    res.status(200).send({
      message: "Profile photo removed successfully",
      success: true,
      data: updatedUser,
    });
  } catch (error) {
    res.status(500).send({
      message: "Error removing profile photo",
      success: false,
      error,
    });
  }
});

module.exports = router;
