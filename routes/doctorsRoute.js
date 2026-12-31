const express = require("express");
const router = express.Router();
const Doctor = require("../models/doctorModel");
const authMiddleware = require("../middlewares/authMiddleware");
const Appointment = require("../models/appointmentModel");
const User = require("../models/userModel");
const moment = require("moment");
const { getStandardAppointmentSlots } = require("../utils/appointmentSlots");

router.post("/get-doctor-info-by-user-id", authMiddleware, async (req, res) => {
  try {
    // Use userId from authMiddleware or from request body
    const userId = req.userId || req.body.userId;
    
    console.log("Fetching doctor info for userId:", userId);
    
    const doctor = await Doctor.findOne({ userId: userId });
    
    if (!doctor) {
      console.log("No doctor found for userId:", userId);
      return res.status(404).send({
        success: false,
        message: "Doctor not found",
      });
    }
    
    console.log("Doctor found:", doctor.firstName, doctor.lastName);
    
    res.status(200).send({
      success: true,
      message: "Doctor info fetched successfully",
      data: doctor,
    });
  } catch (error) {
    console.error("Error getting doctor info:", error);
    res.status(500).send({ 
      message: "Error getting doctor info", 
      success: false, 
      error: error.message 
    });
  }
});

router.post("/get-doctor-info-by-id", authMiddleware, async (req, res) => {
  try {
    console.log("Fetching doctor by ID:", req.body.doctorId);
    const doctor = await Doctor.findOne({ _id: req.body.doctorId });
    console.log("Doctor found:", doctor);
    
    if (!doctor) {
      return res.status(404).send({
        success: false,
        message: "Doctor not found",
        data: null,
      });
    }
    
    res.status(200).send({
      success: true,
      message: "Doctor info fetched successfully",
      data: doctor,
    });
  } catch (error) {
    console.error("Error getting doctor info by ID:", error);
    res
      .status(500)
      .send({ message: "Error getting doctor info", success: false, error });
  }
});

router.post("/update-doctor-profile", authMiddleware, async (req, res) => {
  try {
    const doctor = await Doctor.findOneAndUpdate(
      { userId: req.body.userId },
      req.body
    );
    res.status(200).send({
      success: true,
      message: "Doctor profile updated successfully",
      data: doctor,
    });
  } catch (error) {
    res
      .status(500)
      .send({ message: "Error getting doctor info", success: false, error });
  }
});

router.get(
  "/get-appointments-by-doctor-id",
  authMiddleware,
  async (req, res) => {
    try {
      const doctor = await Doctor.findOne({ userId: req.userId || req.body.userId });
      if (!doctor) {
        return res.status(404).send({
          message: "Doctor not found",
          success: false,
        });
      }
      
      console.log("===== FETCHING DOCTOR APPOINTMENTS =====");
      console.log("Doctor ID:", doctor._id);
      console.log("Doctor ID (String):", String(doctor._id));
      console.log("User ID:", req.userId || req.body.userId);
      
      const appointments = await Appointment.find({ doctorId: String(doctor._id) });
      
      console.log("Found appointments:", appointments.length);
      if (appointments.length > 0) {
        console.log("Sample appointment doctorId:", appointments[0].doctorId);
        console.log("Sample appointment doctorId type:", typeof appointments[0].doctorId);
      }
      console.log("========================================");
      
      res.status(200).send({
        message: "Appointments fetched successfully",
        success: true,
        data: appointments,
      });
    } catch (error) {
      console.log(error);
      res.status(500).send({
        message: "Error fetching appointments",
        success: false,
        error: error.message || error,
      });
    }
  }
);

// Get appointment details for viewing (no populate; ids are stored as strings)
router.get("/get-appointment-details/:appointmentId", authMiddleware, async (req, res) => {
  try {
    const { appointmentId } = req.params;
    const appointment = await Appointment.findById(appointmentId);
    
    if (!appointment) {
      return res.status(404).send({
        message: "Appointment not found",
        success: false,
      });
    }

    res.status(200).send({
      message: "Appointment details fetched successfully",
      success: true,
      data: appointment,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      message: "Error fetching appointment details",
      success: false,
      error,
    });
  }
});

// Complete appointment
router.post("/complete-appointment", authMiddleware, async (req, res) => {
  try {
    const { appointmentId } = req.body;
    const appointment = await Appointment.findByIdAndUpdate(appointmentId, {
      status: 'completed',
      completedAt: new Date()
    });

    if (!appointment) {
      return res.status(404).send({
        message: "Appointment not found",
        success: false,
      });
    }

    // Get doctor info
    const doctor = await Doctor.findOne({ userId: req.userId || req.body.userId });
    const doctorName = doctor ? `Dr. ${doctor.firstName} ${doctor.lastName}` : "Doctor";

    const user = await User.findById(appointment.userId);
    if (user) {
      user.unseenNotifications.push({
        type: "appointment-completed",
        message: `Your appointment with ${doctorName} on ${appointment.date} at ${appointment.time} has been completed successfully`,
        onClickPath: "/appointments",
        createdAt: new Date()
      });
      await user.save();
    }

    // Send notification only to admin
    const adminUser = await User.findOne({ isAdmin: true });
    if (adminUser && adminUser._id.toString() !== appointment.userId.toString()) {
      console.log(`Sending completion notification to admin: ${adminUser.name}`);
      
      adminUser.unseenNotifications = adminUser.unseenNotifications || [];
      adminUser.unseenNotifications.push({
        type: "appointment-completed",
        message: `Appointment completed: Patient ${appointment.userInfo?.name || "Unknown"} with ${doctorName} on ${appointment.date} at ${appointment.time}`,
        onClickPath: "/admin/appointments",
        createdAt: new Date()
      });
      await adminUser.save();
      console.log(`✅ Completion notification sent to admin ${adminUser.name}`);
    }
    console.log("Appointment completion notification sent to patient and admin only");

    res.status(200).send({
      message: "Appointment completed successfully",
      success: true,
    });
  } catch (error) {
    console.log(error);
    res.status(500).send({
      message: "Error completing appointment",
      success: false,
      error,
    });
  }
});

router.post("/change-appointment-status", authMiddleware, async (req, res) => {
  try {
    const { appointmentId, status, rejectionReason } = req.body;

    if (!appointmentId || !status) {
      return res.status(400).send({
        success: false,
        message: "Appointment ID and status are required",
      });
    }

    if (status === "rejected" && !rejectionReason?.trim()) {
      return res.status(400).send({
        success: false,
        message: "Please provide a reason for rejecting the appointment",
      });
    }

    const updateData = {
      status,
    };

    if (status === "rejected") {
      updateData.rejectionReason = rejectionReason.trim();
    } else if (typeof rejectionReason === "string") {
      updateData.rejectionReason = "";
    }

    const appointment = await Appointment.findByIdAndUpdate(
      appointmentId,
      updateData,
      { new: true }
    );

    if (appointment) {
      // Get doctor info
      const doctor = await Doctor.findOne({ userId: req.userId || req.body.userId });
      const doctorName = doctor ? `Dr. ${doctor.firstName} ${doctor.lastName}` : "Doctor";

      const doctorUserAccount = await User.findById(req.userId || req.body.userId);
      if (doctorUserAccount) {
        const appointmentIdStr = String(appointmentId);
        doctorUserAccount.unseenNotifications = doctorUserAccount.unseenNotifications || [];
        doctorUserAccount.seenNotifications = doctorUserAccount.seenNotifications || [];

        let removedNotification = null;
        doctorUserAccount.unseenNotifications = doctorUserAccount.unseenNotifications.filter((notif) => {
          // Check if this notification is for the current appointment
          const isAppointmentNotification = notif?.type === 'new-appointment-request' && 
            String(notif?.data?.appointmentId || "") === appointmentIdStr;
          
          if (isAppointmentNotification) {
            removedNotification = notif;
            console.log("Found and removing notification for appointment:", appointmentIdStr);
            return false; // Remove this notification
          }
          return true; // Keep other notifications
        });

        if (removedNotification) {
          doctorUserAccount.seenNotifications.unshift({
            ...removedNotification,
            createdAt: removedNotification.createdAt || new Date(),
            handledAt: new Date(),
          });
        }

        await doctorUserAccount.save();
      }

      const user = await User.findById(appointment.userId);
      if (user) {
        let userNotificationMessage = `Your appointment with ${doctorName} on ${appointment.date} at ${appointment.time} has been ${status}`;
        if (status === "rejected" && updateData.rejectionReason) {
          userNotificationMessage += `. Reason: ${updateData.rejectionReason}`;
        }
        
        user.unseenNotifications.push({
          type: "appointment-status-changed",
          message: userNotificationMessage,
          onClickPath: "/appointments",
          createdAt: new Date()
        });
        await user.save();
      }

      // Send notification only to admin
      const adminUser = await User.findOne({ isAdmin: true });
      if (adminUser && adminUser._id.toString() !== appointment.userId.toString()) {
        console.log(`Sending status notification to admin: ${adminUser.name}`);
        
        let globalNotificationMessage = `Appointment ${status}: Patient ${appointment.userInfo?.name || "Unknown"} with ${doctorName}. Date: ${appointment.date}, Time: ${appointment.time}`;
        if (status === "rejected" && updateData.rejectionReason) {
          globalNotificationMessage += `. Reason: ${updateData.rejectionReason}`;
        }
        
        adminUser.unseenNotifications = adminUser.unseenNotifications || [];
        adminUser.unseenNotifications.push({
          type: "appointment-status-changed",
          message: globalNotificationMessage,
          onClickPath: "/admin/appointments",
          createdAt: new Date()
        });
        await adminUser.save();
        console.log(`✅ Status notification sent to admin ${adminUser.name}`);
      }
      console.log("Appointment status notification sent to patient and admin only");
    } else {
      console.log("Appointment not found for status change");
    }

    res.status(200).send({
      message: `Appointment ${status === "rejected" ? "rejected with reason" : "status updated successfully"}`,
      success: true,
      data: appointment
    });
  } catch (error) {
    console.log("Error changing appointment status:", error);
    res.status(500).send({
      message: "Error changing appointment status",
      success: false,
      error,
    });
  }
});

// Update appointment details (doctor-only): reschedule, add notes/prescription/follow-up
router.post("/update-appointment", authMiddleware, async (req, res) => {
  try {
    const { appointmentId, date, time, doctorNotes, prescription, followUpDate } = req.body;

    const update = {};
    if (date) update.date = date;
    if (time) update.time = time;
    if (typeof doctorNotes === 'string') update.doctorNotes = doctorNotes;
    if (typeof prescription === 'string') update.prescription = prescription;
    if (followUpDate) update.followUpDate = followUpDate;

    const appointment = await Appointment.findByIdAndUpdate(appointmentId, update, { new: true });

    if (!appointment) {
      return res.status(404).send({ success: false, message: "Appointment not found" });
    }

    // Get doctor info
    const doctor = await Doctor.findOne({ userId: req.userId || req.body.userId });
    const doctorName = doctor ? `Dr. ${doctor.firstName} ${doctor.lastName}` : "Doctor";

    const user = await User.findById(appointment.userId);
    if (user) {
      const changes = [];
      if (date) changes.push(`Date: ${date}`);
      if (time) changes.push(`Time: ${time}`);
      if (doctorNotes) changes.push("Doctor notes added");
      if (prescription) changes.push("Prescription added");
      if (followUpDate) changes.push(`Follow-up: ${followUpDate}`);

      user.unseenNotifications.push({
        type: "appointment-updated",
        message: `Your appointment with ${doctorName} has been updated. ${changes.join(", ")}`,
        onClickPath: "/appointments",
        createdAt: new Date()
      });
      await user.save();
    }

    // Send notification only to admin
    const adminUser = await User.findOne({ isAdmin: true });
    if (adminUser && adminUser._id.toString() !== appointment.userId.toString()) {
      console.log(`Sending update notification to admin: ${adminUser.name}`);
      
      const changes = [];
      if (date) changes.push(`Date: ${date}`);
      if (time) changes.push(`Time: ${time}`);
      if (doctorNotes) changes.push("Doctor notes added");
      if (prescription) changes.push("Prescription added");
      if (followUpDate) changes.push(`Follow-up: ${followUpDate}`);
      
      adminUser.unseenNotifications = adminUser.unseenNotifications || [];
      adminUser.unseenNotifications.push({
        type: "appointment-updated",
        message: `Appointment updated: Patient ${appointment.userInfo?.name || "Unknown"} with ${doctorName}. ${changes.join(", ")}`,
        onClickPath: "/admin/appointments",
        createdAt: new Date()
      });
      await adminUser.save();
      console.log(`✅ Update notification sent to admin ${adminUser.name}`);
    }
    console.log("Appointment update notification sent to patient and admin only");

    res.status(200).send({ success: true, message: "Appointment updated successfully", data: appointment });
  } catch (error) {
    console.log(error);
    res.status(500).send({ success: false, message: "Error updating appointment", error });
  }
});

module.exports = router;

// Set or update doctor's availability (working days, timings, slot duration, holidays)
router.post("/set-availability", authMiddleware, async (req, res) => {
  try {
    const { workingDays, morningShift, afternoonShift, slotDurationMinutes, holidays } = req.body;
    const doctor = await Doctor.findOne({ userId: req.userId || req.body.userId });
    if (!doctor) {
      return res.status(404).send({ success: false, message: "Doctor not found" });
    }
    
    if (workingDays) doctor.workingDays = workingDays;
    if (morningShift) doctor.morningShift = morningShift;
    if (afternoonShift) doctor.afternoonShift = afternoonShift;
    if (slotDurationMinutes) doctor.slotDurationMinutes = slotDurationMinutes;
    if (holidays) doctor.holidays = holidays;

    await doctor.save();
    return res.status(200).send({ success: true, message: "Availability updated", data: doctor });
  } catch (error) {
    console.log(error);
    return res.status(500).send({ success: false, message: "Error updating availability", error });
  }
});

// Get available slots for a date (DD-MM-YYYY)
router.post("/available-slots", authMiddleware, async (req, res) => {
  try {
    const { doctorId, date } = req.body; // date format: DD-MM-YYYY
    if (typeof date !== "string") {
      return res.status(400).send({ success: false, message: "Please select a valid appointment date" });
    }

    const m = moment(date, "DD-MM-YYYY", true);
    if (!m.isValid() || m.isBefore(moment().startOf("day"))) {
      return res.status(400).send({ success: false, message: "Please select a current or future date" });
    }

    const doctor = doctorId
      ? await Doctor.findById(doctorId)
      : await Doctor.findOne({ userId: req.userId || req.body.userId });

    if (!doctor) {
      return res.status(404).send({ success: false, message: "Doctor not found" });
    }

    // Remove booked/conflicting slots on that date
    const dateStr = m.format("DD-MM-YYYY");
    const appts = await Appointment.find({ doctorId: String(doctor._id), date: dateStr });
    const takenTimes = new Set(appts.map(a => a.time));
    const available = getStandardAppointmentSlots().filter((slot) => {
      const isFutureSlot = !m.isSame(moment(), "day") ||
        moment(`${dateStr} ${slot}`, "DD-MM-YYYY HH:mm").isAfter(moment());
      return isFutureSlot && !takenTimes.has(slot);
    });

    return res.status(200).send({ success: true, data: available });
  } catch (error) {
    console.log(error);
    return res.status(500).send({ success: false, message: "Error fetching slots", error });
  }
});
