import railTripsRouter from './trips.js';
import { trainsPage } from './trains.js'; // Removed trainsApi from this import
import apiRouter from './api-routes.js'; // NEW IMPORT
import { Router } from 'express';
import { homePage, aboutPage, testErrorPage } from './index.js';

const router = Router();

// Home page
router.get('/', homePage);

// About page
router.get('/about', aboutPage);

// Trains page
router.get('/trains', trainsPage);

// API Routes (Trains and Trips)
router.use('/api', apiRouter); // NEW: This handles /api/trains and /api/trips

// Rail trips
router.use('/trips', railTripsRouter);

// Test 500 error page
router.get('/500', testErrorPage);

export default router;