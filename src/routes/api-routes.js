import { Router } from 'express';
import { getAllTrips, getTripById } from '../controllers/trips.js';
import { getAllBookings } from '../controllers/bookings.js';

const router = Router();

// ==========================================
// TRAINS API (Refactored from trains.js)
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
// TRIPS API (Feature Set 1)
// ==========================================
// @route GET /api/trips
// @desc Get all trips
router.get('/trips', getAllTrips);

// @route GET /api/trips/:id
// @desc Get a single trip by ID
router.get('/trips/:id', getTripById);

// ==========================================
// BOOKINGS API (Feature Set 3)
// ==========================================
// @route GET /api/bookings
// @desc Get all bookings
router.get('/bookings', getAllBookings);

export default router;