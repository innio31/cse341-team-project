import { Router } from 'express';
import { getAllTrips, getTripById } from '../controllers/trips.js';
import { getAllBookings } from '../controllers/bookings.js';
import {
  getSchedulesForTrip,
  getSchedulesForTripAndMonth
} from '../controllers/schedules.js';
import {
  getAllTicketClasses,
  getTicketClassesForDay
} from '../controllers/ticket-classes.js';

const router = Router();

// ==========================================
// TRAINS API
// ==========================================
router.get('/trains', async (req, res, next) => {
  try {
    const { getDb } = await import('../db/connect.js');
    const trains = await getDb()
      .collection('trains')
      .find({})
      .toArray();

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

// ==========================================
// TICKET CLASSES API
// ==========================================

/**
 * @openapi
 * /api/ticket-classes:
 *   get:
 *     summary: Get all ticket classes or filter ticket classes available for a specific day of the week
 *     tags:
 *       - Ticket Classes
 *     parameters:
 *       - in: query
 *         name: day
 *         required: false
 *         description: Optional day of the week (monday through sunday, case-insensitive)
 *         schema:
 *           type: string
 *           enum:
 *             - monday
 *             - tuesday
 *             - wednesday
 *             - thursday
 *             - friday
 *             - saturday
 *             - sunday
 *     responses:
 *       200:
 *         description: A list of matching ticket class objects
 *       400:
 *         description: Invalid day query parameter
 *       500:
 *         description: Failed to fetch ticket classes
 */
router.get('/ticket-classes', (req, res) => {
  if (req.query.day !== undefined) {
    return getTicketClassesForDay(req, res);
  }

  return getAllTicketClasses(req, res);
});

export default router;
