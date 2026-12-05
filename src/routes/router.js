
import railTripsRouter from './trips.js';
import { trainsPage } from './trains.js';
import apiRouter from './api-routes.js';
import { Router } from 'express';
import { homePage, aboutPage, testErrorPage } from './index.js';
import { renderBookingsAdmin } from '../controllers/bookings.js';
import { registerUser, loginUser, logoutUser } from '../controllers/auth.js';
import { requirePageLogin, requirePageRole } from '../middleware/auth.js';

const router = Router();

// Home page
router.get('/', homePage);

// About page
router.get('/about', aboutPage);

// Admin Dashboard - restricted to administrators
router.get(
    '/admin-dashboard',
    requirePageLogin,
    requirePageRole('admin'),
    (req, res) => {
        res.render('admin-dashboard', {
            title: 'Admin Dashboard',
        });
    }
);

// Registration page
router.get('/register', (req, res) => {
    res.render('register', {
        title: 'Create Account',
    });
});

// Login page
router.get('/login', (req, res) => {
    const success = req.query.registered
        ? 'Your account has been created successfully. Please log in.'
        : null;

    res.render('login', {
        title: 'Login',
        success,
    });
});

// Process login form
router.post('/login', loginUser);

// Process logout
router.post('/logout', logoutUser);

// Process registration form
router.post('/register', registerUser);

// Trains page
router.get('/trains', trainsPage);

// API Routes (Trains, Trips, and Bookings)
router.use('/api', apiRouter);

// Rail trips
router.use('/trips', railTripsRouter);

// Test 500 error page
router.get('/500', testErrorPage);

// Bookings Admin Page
router.get('/bookings-admin', renderBookingsAdmin);

export default router;
