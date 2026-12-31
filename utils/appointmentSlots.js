const moment = require("moment");

const START_MINUTES = 8 * 60;
const END_MINUTES = 20 * 60;
const SLOT_DURATION_MINUTES = 15;

const getStandardAppointmentSlots = () => {
  const slots = [];

  for (let minutes = START_MINUTES; minutes < END_MINUTES; minutes += SLOT_DURATION_MINUTES) {
    const hours = String(Math.floor(minutes / 60)).padStart(2, "0");
    const slotMinutes = String(minutes % 60).padStart(2, "0");
    slots.push(`${hours}:${slotMinutes}`);
  }

  return slots;
};

const isStandardAppointmentSlot = (time) => {
  if (typeof time !== "string") {
    return false;
  }

  const parsedTime = moment(time, "HH:mm", true);
  const minutesAfterMidnight = parsedTime.hours() * 60 + parsedTime.minutes();
  return parsedTime.isValid() &&
    minutesAfterMidnight % SLOT_DURATION_MINUTES === 0 &&
    minutesAfterMidnight >= START_MINUTES &&
    minutesAfterMidnight < END_MINUTES;
};

module.exports = {
  getStandardAppointmentSlots,
  isStandardAppointmentSlot,
};
