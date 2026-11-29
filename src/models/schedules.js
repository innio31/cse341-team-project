import schedule from "./schemas/schedules.js";

export async function getSchedulesByTripId(tripId, month) {
    const query = { tripId };

    if (month) {
        query.month = Number(month);
    }

    return schedule.find(query).lean();
}