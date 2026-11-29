import { getSchedulesByTripId as findSchedules } from "../models/schedules.js";

export async function getSchedulesForTrip(req, res) {
    try {
        const { id } = req.params;
        const schedules = await findSchedules(id);
        return res.status(200).json(schedules);
    } catch (error) {
        console.error("Error fetching schedules:", error);
        return res.status(500).json({ error: "Failed to fetch schedules" });
    }
}

export async function getSchedulesForTripAndMonth(req, res) {
    try {
        const { id } = req.params;
        const { month } = req.query;

        if (!month) {
            return res.status(400).json({ error: "Month query parameter is required" });
        }

        const schedules = await findSchedules(id, month);
        return res.status(200).json(schedules);
    } catch (error) {
        console.error("Error fetching schedules for month:", error);
        return res.status(500).json({ error: "Failed to fetch schedules" });
    }
}