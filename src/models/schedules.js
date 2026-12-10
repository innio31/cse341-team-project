import schedule from './schemas/schedules.js';

export async function getAllSchedules() {
  return schedule.find({}).sort({ id: 1 }).lean();
}

export async function getScheduleById(id) {
  return schedule.findOne({ id }).lean();
}

export async function getSchedulesByTripId(tripId, month) {
  const query = { tripId };

  if (month) {
    query.month = Number(month);
  }

  return schedule.find(query).lean();
}
