import {
  getAllSchedules as findAllSchedules,
  getScheduleById as findScheduleById,
  getSchedulesByTripId as findSchedules
} from '../models/schedules.js';

export async function getAllSchedules(req, res) {
  try {
    const schedules = await findAllSchedules();
    return res.status(200).json(schedules);
  } catch (error) {
    console.error('Error fetching all schedules:', error);
    return res.status(500).json({ error: 'Failed to fetch schedules' });
  }
}

export async function getScheduleById(req, res) {
  try {
    const { id } = req.params;
    const trimmedId = typeof id === 'string' ? id.trim() : '';

    if (!/^[1-9]\d*$/.test(trimmedId)) {
      return res.status(400).json({ error: 'Schedule id must be a positive integer.' });
    }

    const numericId = Number.parseInt(trimmedId, 10);
    if (!Number.isSafeInteger(numericId)) {
      return res.status(400).json({ error: 'Schedule id must be a valid integer.' });
    }

    const schedule = await findScheduleById(numericId);
    if (!schedule) {
      return res.status(404).json({ error: 'Schedule not found' });
    }

    return res.status(200).json(schedule);
  } catch (error) {
    console.error('Error fetching schedule by id:', error);
    return res.status(500).json({ error: 'Failed to fetch schedule' });
  }
}

export async function getSchedulesForTrip(req, res) {
  try {
    const { id } = req.params;
    const schedules = await findSchedules(id);
    return res.status(200).json(schedules);
  } catch (error) {
    console.error('Error fetching schedules:', error);
    return res.status(500).json({ error: 'Failed to fetch schedules' });
  }
}

export async function getSchedulesForTripAndMonth(req, res) {
  try {
    const { id } = req.params;
    const { month } = req.query;

    if (!month) {
      return res.status(400).json({ error: 'Month query parameter is required' });
    }

    const schedules = await findSchedules(id, month);
    return res.status(200).json(schedules);
  } catch (error) {
    console.error('Error fetching schedules for month:', error);
    return res.status(500).json({ error: 'Failed to fetch schedules' });
  }
}
