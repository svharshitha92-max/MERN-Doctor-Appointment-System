const Appointment = require("../models/appointmentModel");
const User = require("../models/userModel");
const Doctor = require("../models/doctorModel");
const moment = require("moment");
const { sendAppointmentReminderEmail, sendAppointmentReminderSMS } = require("./emailService");

// Function to check and send reminders
async function checkAndSendReminders() {
  try {
    const now = moment();
    console.log(`\n=== REMINDER CHECK at ${now.format("DD-MM-YYYY HH:mm:ss")} ===`);
    
    // Calculate time window - 30 minutes from now (with 1 minute tolerance)
    // We check if appointment is between 29 and 31 minutes from now
    const reminderStart = moment(now).add(29, "minutes");
    const reminderEnd = moment(now).add(31, "minutes");
    
    console.log(`Looking for appointments between:`);
    console.log(`  Start: ${reminderStart.format("DD-MM-YYYY HH:mm")}`);
    console.log(`  End: ${reminderEnd.format("DD-MM-YYYY HH:mm")}`);
    
    // Find all pending and approved appointments that haven't been reminded yet
    const appointments = await Appointment.find({
      status: { $in: ["pending", "approved"] },
      $or: [
        { reminderSent: { $exists: false } },
        { reminderSent: false }
      ]
    });
    
    console.log(`Total appointments to check: ${appointments.length}`);
    
    let remindersSent = 0;
    let appointmentsChecked = 0;
    let pastAppointmentsSkipped = 0;
    
    for (const appointment of appointments) {
      try {
        appointmentsChecked++;
        
        // Parse appointment date and time
        const appointmentDateTime = moment(
          `${appointment.date} ${appointment.time}`,
          "DD-MM-YYYY HH:mm"
        );
        
        // Skip if appointment date/time is invalid
        if (!appointmentDateTime.isValid()) {
          console.log(`  ✗ Invalid date/time format for appointment ${appointment._id}`);
          continue;
        }
        
        // Skip if appointment is in the past
        if (appointmentDateTime.isBefore(now)) {
          pastAppointmentsSkipped++;
          // Only log past appointments in development mode
          if (process.env.NODE_ENV !== 'production') {
            console.log(`  ✗ Appointment ${appointment._id} is in the past, skipping`);
          }
          continue;
        }
        
        // Calculate time difference in minutes
        const minutesUntilAppointment = appointmentDateTime.diff(now, 'minutes', true);
        
        // Only show detailed logs in development mode
        if (process.env.NODE_ENV !== 'production') {
          console.log(`\n[${appointmentsChecked}/${appointments.length}] Checking appointment:`);
          console.log(`  ID: ${appointment._id}`);
          console.log(`  Date/Time: ${appointment.date} ${appointment.time}`);
          console.log(`  Parsed DateTime: ${appointmentDateTime.format("DD-MM-YYYY HH:mm")}`);
          console.log(`  Minutes until appointment: ${minutesUntilAppointment.toFixed(2)}`);
          console.log(`  Status: ${appointment.status}`);
          console.log(`  Reminder sent: ${appointment.reminderSent || false}`);
        }
        
        // Check if appointment is approximately 30 minutes away (between 29 and 31 minutes)
        if (minutesUntilAppointment >= 29 && minutesUntilAppointment <= 31) {
          console.log(`  ✓ SENDING REMINDER - Appointment is in ~30 minutes`);
          
          // Send reminder to user
          if (appointment.userId) {
            const user = await User.findById(appointment.userId);
            if (user) {
              const doctorName = `Dr. ${appointment.doctorInfo?.firstName || ""} ${appointment.doctorInfo?.lastName || ""}`.trim() || "your doctor";
              const reminderMessage = `Reminder: You have an appointment with ${doctorName} in 30 minutes (${appointment.time})`;
              
              // Send in-app notification
              user.unseenNotifications.push({
                type: "appointment-reminder",
                message: reminderMessage,
                onClickPath: "/appointments",
                createdAt: new Date()
              });
              await user.save();
              console.log(`  ✓ In-app reminder sent to user: ${user.name} (${user.email})`);
              
              // Send email notification
              if (user.email) {
                const emailResult = await sendAppointmentReminderEmail(
                  user.email,
                  user.name,
                  doctorName,
                  appointment.date,
                  appointment.time
                );
                if (emailResult.success) {
                  console.log(`  ✓ Email reminder sent to: ${user.email}`);
                } else {
                  console.error(`  ✗ Failed to send email: ${emailResult.error}`);
                }
              }
              
              // Send SMS notification
              if (user.phoneNumber) {
                const smsResult = await sendAppointmentReminderSMS(
                  user.phoneNumber,
                  user.name,
                  doctorName,
                  appointment.date,
                  appointment.time
                );
                if (smsResult.success) {
                  console.log(`  ✓ SMS reminder sent to: ${user.phoneNumber}`);
                } else {
                  console.error(`  ✗ Failed to send SMS: ${smsResult.error}`);
                }
              }
            }
          }
          
          // Send reminder to doctor
          if (appointment.doctorId) {
            const doctor = await Doctor.findById(appointment.doctorId);
            if (doctor && doctor.userId) {
              const doctorUser = await User.findById(doctor.userId);
              if (doctorUser) {
                const patientName = appointment.userInfo?.name || "a patient";
                const doctorFullName = `Dr. ${doctor.firstName} ${doctor.lastName}`;
                const reminderMessage = `Reminder: You have an appointment with ${patientName} in 30 minutes (${appointment.time})`;
                
                // Send in-app notification
                doctorUser.unseenNotifications.push({
                  type: "appointment-reminder",
                  message: reminderMessage,
                  onClickPath: "/doctor/appointments",
                  createdAt: new Date()
                });
                await doctorUser.save();
                console.log(`  ✓ In-app reminder sent to doctor: ${doctorUser.name} (${doctorUser.email})`);
                
                // Send email notification
                if (doctorUser.email) {
                  const emailResult = await sendAppointmentReminderEmail(
                    doctorUser.email,
                    doctorUser.name,
                    doctorFullName,
                    appointment.date,
                    appointment.time
                  );
                  if (emailResult.success) {
                    console.log(`  ✓ Email reminder sent to doctor: ${doctorUser.email}`);
                  } else {
                    console.error(`  ✗ Failed to send email to doctor: ${emailResult.error}`);
                  }
                }
                
                // Send SMS notification
                if (doctorUser.phoneNumber) {
                  const smsResult = await sendAppointmentReminderSMS(
                    doctorUser.phoneNumber,
                    doctorUser.name,
                    doctorFullName,
                    appointment.date,
                    appointment.time
                  );
                  if (smsResult.success) {
                    console.log(`  ✓ SMS reminder sent to doctor: ${doctorUser.phoneNumber}`);
                  } else {
                    console.error(`  ✗ Failed to send SMS to doctor: ${smsResult.error}`);
                  }
                }
              }
            }
          }
          
          // Mark reminder as sent
          appointment.reminderSent = true;
          await appointment.save();
          console.log(`  ✓ Marked reminder as sent for appointment ${appointment._id}`);
          
          remindersSent++;
        } else if (process.env.NODE_ENV !== 'production') {
          console.log(`  ✗ Not in reminder window (need 29-31 minutes, got ${minutesUntilAppointment.toFixed(2)} minutes)`);
        }
      } catch (error) {
        console.error(`Error processing appointment ${appointment._id}:`, error);
      }
    }
    
    console.log(`\n=== REMINDER CHECK COMPLETE ===`);
    console.log(`Checked: ${appointmentsChecked} appointments`);
    console.log(`Sent: ${remindersSent} reminders`);
    if (pastAppointmentsSkipped > 0) {
      console.log(`Skipped: ${pastAppointmentsSkipped} past appointments`);
    }
    console.log(`================================\n`);
  } catch (error) {
    console.error("Error in checkAndSendReminders:", error);
  }
}

// Start the reminder service
function startReminderService() {
  console.log("\n========================================");
  console.log("Starting Appointment Reminder Service");
  console.log("Check Frequency: Every 1 minute");
  console.log("Reminder Timing: 30 minutes before appointment");
  console.log("========================================\n");
  
  // Run immediately on startup
  checkAndSendReminders();
  
  // Run every 1 minute for more accurate reminders
  const intervalId = setInterval(() => {
    checkAndSendReminders();
  }, 1 * 60 * 1000); // 1 minute in milliseconds
  
  console.log("Reminder service is now active and running\n");
  
  return intervalId;
}

module.exports = { startReminderService, checkAndSendReminders };