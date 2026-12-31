const nodemailer = require("nodemailer");
const twilio = require("twilio");

// Twilio client
let twilioClient = null;
if (process.env.TWILIO_ACCOUNT_SID && process.env.TWILIO_AUTH_TOKEN) {
  if (/^AC[a-f\d]{32}$/i.test(process.env.TWILIO_ACCOUNT_SID)) {
    twilioClient = twilio(process.env.TWILIO_ACCOUNT_SID, process.env.TWILIO_AUTH_TOKEN);
  } else {
    console.error("Invalid TWILIO_ACCOUNT_SID format; SMS service will not be initialized.");
  }
}

// Create transporter
const createTransporter = () => {
  // Verify that environment variables are set
  if (!process.env.EMAIL_USER || !process.env.EMAIL_PASSWORD) {
    throw new Error("Email configuration missing: EMAIL_USER and EMAIL_PASSWORD must be set in .env file");
  }
  
  return nodemailer.createTransport({
    service: "gmail",
    host: "smtp.gmail.com",
    port: 587,
    secure: false, // true for 465, false for other ports
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASSWORD,
    },
    tls: {
      rejectUnauthorized: false
    }
  });
};

// Send OTP/Reset Token Email
const sendResetTokenEmail = async (userEmail, userName, resetToken) => {
  try {
    // Validate input parameters
    if (!userEmail || !userName || !resetToken) {
      throw new Error("Missing required parameters: userEmail, userName, and resetToken are required");
    }
    
    const transporter = createTransporter();

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: userEmail,
      subject: "Password Reset OTP - Doctor Appointment System",
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              color: #333;
            }
            .container {
              max-width: 600px;
              margin: 0 auto;
              padding: 20px;
              background-color: #f4f4f4;
            }
            .content {
              background-color: white;
              padding: 30px;
              border-radius: 10px;
              box-shadow: 0 2px 5px rgba(0,0,0,0.1);
            }
            .header {
              text-align: center;
              color: #1890ff;
              margin-bottom: 20px;
            }
            .otp-box {
              background-color: #e6f7ff;
              border: 2px solid #1890ff;
              border-radius: 5px;
              padding: 20px;
              text-align: center;
              margin: 20px 0;
            }
            .otp-code {
              font-size: 32px;
              font-weight: bold;
              color: #1890ff;
              letter-spacing: 5px;
            }
            .warning {
              color: #ff4d4f;
              font-size: 14px;
              margin-top: 20px;
            }
            .footer {
              text-align: center;
              margin-top: 30px;
              font-size: 12px;
              color: #666;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="content">
              <h1 class="header">🔐 Password Reset Request</h1>
              
              <p>Hello <strong>${userName}</strong>,</p>
              
              <p>We received a request to reset your password for your Doctor Appointment System account.</p>
              
              <p>Your One-Time Password (OTP) for password reset is:</p>
              
              <div class="otp-box">
                <div class="otp-code">${resetToken}</div>
              </div>
              
              <p><strong>Important:</strong></p>
              <ul>
                <li>This OTP is valid for <strong>1 hour</strong></li>
                <li>Do not share this OTP with anyone</li>
                <li>If you didn't request this, please ignore this email</li>
              </ul>
              
              <p class="warning">⚠️ For security reasons, this OTP will expire in 1 hour.</p>
              
              <div class="footer">
                <p>This is an automated email. Please do not reply.</p>
                <p>&copy; ${new Date().getFullYear()} Doctor Appointment System. All rights reserved.</p>
              </div>
            </div>
          </div>
        </body>
        </html>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log("Reset token email sent successfully:", info.messageId);
    console.log("Email sent to:", userEmail);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error("Error sending reset token email:", error);
    console.error("Email details - To:", userEmail, "From:", process.env.EMAIL_USER);
    return { success: false, error: error.message };
  }
};

// Send appointment reminder email
const sendAppointmentReminderEmail = async (userEmail, userName, doctorName, date, time) => {
  try {
    const transporter = createTransporter();

    const mailOptions = {
      from: process.env.EMAIL_USER,
      to: userEmail,
      subject: "Appointment Reminder - Doctor Appointment System",
      html: `
        <!DOCTYPE html>
        <html>
        <head>
          <style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              color: #333;
            }
            .container {
              max-width: 600px;
              margin: 0 auto;
              padding: 20px;
              background-color: #f4f4f4;
            }
            .content {
              background-color: white;
              padding: 30px;
              border-radius: 10px;
              box-shadow: 0 2px 5px rgba(0,0,0,0.1);
            }
            .header {
              text-align: center;
              color: #52c41a;
              margin-bottom: 20px;
            }
            .appointment-box {
              background-color: #f6ffed;
              border: 2px solid #52c41a;
              border-radius: 5px;
              padding: 20px;
              margin: 20px 0;
            }
            .appointment-details {
              font-size: 16px;
              margin: 10px 0;
            }
            .footer {
              text-align: center;
              margin-top: 30px;
              font-size: 12px;
              color: #666;
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="content">
              <h1 class="header">⏰ Appointment Reminder</h1>
              
              <p>Hello <strong>${userName}</strong>,</p>
              
              <p>This is a friendly reminder about your upcoming appointment:</p>
              
              <div class="appointment-box">
                <div class="appointment-details">👨‍⚕️ <strong>Doctor:</strong> ${doctorName}</div>
                <div class="appointment-details">📅 <strong>Date:</strong> ${date}</div>
                <div class="appointment-details">🕐 <strong>Time:</strong> ${time}</div>
              </div>
              
              <p><strong>Your appointment is in 30 minutes!</strong></p>
              
              <p>Please make sure to arrive on time. If you need to reschedule or cancel, please contact us as soon as possible.</p>
              
              <div class="footer">
                <p>This is an automated email. Please do not reply.</p>
                <p>&copy; ${new Date().getFullYear()} Doctor Appointment System. All rights reserved.</p>
              </div>
            </div>
          </div>
        </body>
        </html>
      `,
    };

    const info = await transporter.sendMail(mailOptions);
    console.log("Appointment reminder email sent successfully:", info.messageId);
    console.log("Email sent to:", userEmail);
    return { success: true, messageId: info.messageId };
  } catch (error) {
    console.error("Error sending appointment reminder email:", error);
    return { success: false, error: error.message };
  }
};

// Send OTP/Reset Token via SMS
const sendResetTokenSMS = async (phoneNumber, userName, resetToken) => {
  try {
    if (!twilioClient) {
      console.error("Twilio client not initialized. Please configure TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN in .env");
      return { success: false, error: "SMS service not configured" };
    }

    if (!process.env.TWILIO_PHONE_NUMBER) {
      console.error("TWILIO_PHONE_NUMBER not configured in .env");
      return { success: false, error: "Twilio phone number not configured" };
    }

    // Ensure phone number is in E.164 format (+[country code][number])
    let formattedPhone = phoneNumber;
    if (!phoneNumber.startsWith("+")) {
      // Assuming Indian phone numbers, add +91
      formattedPhone = `+91${phoneNumber}`;
    }

    const message = await twilioClient.messages.create({
      body: `Hello ${userName},

Your One-Time Password (OTP) for password reset is: ${resetToken}

This code is valid for 1 hour. Do not share this code with anyone.

- Doctor Appointment System`,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: formattedPhone,
    });

    console.log("Reset token SMS sent successfully:", message.sid);
    console.log("SMS sent to:", formattedPhone);
    return { success: true, messageId: message.sid };
  } catch (error) {
    console.error("Error sending reset token SMS:", error);
    return { success: false, error: error.message };
  }
};

// Send appointment reminder via SMS
const sendAppointmentReminderSMS = async (phoneNumber, userName, doctorName, date, time) => {
  try {
    if (!twilioClient) {
      console.error("Twilio client not initialized. Please configure TWILIO_ACCOUNT_SID and TWILIO_AUTH_TOKEN in .env");
      return { success: false, error: "SMS service not configured" };
    }

    if (!process.env.TWILIO_PHONE_NUMBER) {
      console.error("TWILIO_PHONE_NUMBER not configured in .env");
      return { success: false, error: "Twilio phone number not configured" };
    }

    // Ensure phone number is in E.164 format (+[country code][number])
    let formattedPhone = phoneNumber;
    if (!phoneNumber.startsWith("+")) {
      // Assuming Indian phone numbers, add +91
      formattedPhone = `+91${phoneNumber}`;
    }

    const message = await twilioClient.messages.create({
      body: `Hello ${userName},

Reminder: You have an appointment with ${doctorName} in 30 minutes!

Date: ${date}
Time: ${time}

Please arrive on time.

- Doctor Appointment System`,
      from: process.env.TWILIO_PHONE_NUMBER,
      to: formattedPhone,
    });

    console.log("Appointment reminder SMS sent successfully:", message.sid);
    console.log("SMS sent to:", formattedPhone);
    return { success: true, messageId: message.sid };
  } catch (error) {
    console.error("Error sending appointment reminder SMS:", error);
    return { success: false, error: error.message };
  }
};

module.exports = {
  sendResetTokenEmail,
  sendAppointmentReminderEmail,
  sendResetTokenSMS,
  sendAppointmentReminderSMS,
};
