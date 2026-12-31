const mongoose = require("mongoose");
const doctorSchema = new mongoose.Schema(
  {
    userId: {
      type: String,
      required: true,
    },
    firstName: {
      type: String,
      required: true,
    },
    lastName: {
      type: String,
      required: true,
    },
    phoneNumber: {
      type: String,
      required: true,
    },
    address: {
      type: String,
      required: true,
    },
    medicalCollege: {
      type: String,
      required: true,
    },
    graduationYear: {
      type: Number,
      required: true,
    },
    photo: {
      type: String,
      required: true,
    },
    mbbsCertificate: {
      type: String,
      required: true,
    },
    internshipCertificate: {
      type: String,
      required: true,
    },
    specialization: {
      type: String,
      required: true,
    },
    experience: {
      type: Number,
      required: true,
    },
    feePerConsultation: {
      type: Number,
      required: true,
    },
    workingDays: {
      type: [String],
      default: [],
    },
    // Morning shift timings [start, end]
    morningShift: {
      type: Array,
      default: [],
    },
    // Afternoon shift timings [start, end]
    afternoonShift: {
      type: Array,
      default: [],
    },
    // Clinic or Hospital Name
    clinicName: {
      type: String,
      required: false,
    },
    // Slot duration in minutes for generating availability
    slotDurationMinutes: {
      type: Number,
      default: 15,
      min: 5,
      max: 240,
    },
    // List of holiday dates in format DD-MM-YYYY
    holidays: {
      type: [String],
      default: [],
    },
    status: {
      type: String,
      default: "pending",
    }
  },
  {
    timestamps: true,
  }
);

const doctorModel = mongoose.model("doctors", doctorSchema);
module.exports = doctorModel;