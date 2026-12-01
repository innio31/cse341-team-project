import { Router } from 'express';
import { getAllTrips, getTripById } from '../controllers/trips.js';
import { getAllBookings } from '../controllers/bookings.js';
import { getSchedulesForTrip, getSchedulesForTripAndMonth } from '../controllers/schedules.js';
import {
    requireApiLogin,
    requireApiRole,
} from '../middleware/auth.js';

const router = Router();

// ==========================================
// TRAINS API
// ==========================================
router.get('/trains', async (req, res, next) => {
  try {
    const { getDb } = await import('../db/connect.js');
    const trains = await getDb().collection('trains').find({}).toArray();
    return res.json({ trains });
  } catch (error) {
    return next(error);
  }
});

// ==========================================
// TRIPS API
// ==========================================
// @route GET /api/trips
router.get('/trips', getAllTrips);

// @route GET /api/trips/:id
router.get('/trips/:id', getTripById);

// ==========================================
// SCHEDULES API
// ==========================================
// @route GET /api/trips/:id/schedules
// @route GET /api/trips/:id/schedules?month={month}
router.get('/trips/:id/schedules', (req, res, next) => {
  if (req.query.month) {
    return getSchedulesForTripAndMonth(req, res, next);
  }
  return getSchedulesForTrip(req, res, next);
});

// ==========================================
// BOOKINGS API
// ==========================================
// @route GET /api/bookings
router.get('/bookings', getAllBookings);


export default router;