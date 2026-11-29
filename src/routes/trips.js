import { bookingPage, processBookingRequest } from './book.js';
import confirmationPage from './confirm.js';
import { renderTripList, renderTripDetails } from '../controllers/trips.js'; // NEW IMPORT
import { Router } from 'express';

const router = Router();

// List all trips
router.get('/', renderTripList);

// Trip details page
router.get('/:tripId', renderTripDetails);

// Book ticket
router.get('/booking/:scheduleId', bookingPage);
router.post('/book', processBookingRequest);

// Booking confirmation page
router.get('/confirmation/:confirmationId', confirmationPage);

export default router;