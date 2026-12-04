import { Router } from 'express';
import { getAllTrips, getTripById } from '../controllers/trips.js';
import { getAllBookings } from '../controllers/bookings.js';
import { getSchedulesForTrip, getSchedulesForTripAndMonth } from '../controllers/schedules.js';
import { getUsers, updateUser, deleteUser } from '../controllers/users.js';
import { requireApiLogin } from '../middleware/auth.js';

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

// ==========================================
// USERS API (Protected)
// ==========================================
/**
 * @openapi
 * /api/users:
 *   get:
 *     summary: Get users visible to the authenticated user (all users for admins, own record for customers)
 *     tags:
 *       - Users
 *     responses:
 *       200:
 *         description: Array of safe user objects (without passwordHash)
 *       401:
 *         description: Authentication required
 *       500:
 *         description: Unable to retrieve users
 */
router.get('/users', requireApiLogin, getUsers);

/**
 * @openapi
 * /api/users/{id}:
 *   put:
 *     summary: Update a user's details (self or admin; only admins may change roles)
 *     tags:
 *       - Users
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: MongoDB ObjectId of the user
 *         schema:
 *           type: string
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - displayName
 *               - username
 *               - email
 *             properties:
 *               displayName:
 *                 type: string
 *               username:
 *                 type: string
 *               email:
 *                 type: string
 *               role:
 *                 type: string
 *                 enum:
 *                   - customer
 *                   - admin
 *     responses:
 *       200:
 *         description: User updated successfully
 *       400:
 *         description: Invalid user id or fields
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Forbidden
 *       404:
 *         description: User not found
 *       409:
 *         description: Duplicate username or email
 *       500:
 *         description: Unable to update user
 */
router.put('/users/:id', requireApiLogin, updateUser);

/**
 * @openapi
 * /api/users/{id}:
 *   delete:
 *     summary: Delete a user account (self or admin)
 *     tags:
 *       - Users
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: MongoDB ObjectId of the user
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Authenticated user deleted their own account and session was cleared
 *       204:
 *         description: User deleted by an administrator
 *       400:
 *         description: Invalid user id
 *       401:
 *         description: Authentication required
 *       403:
 *         description: Forbidden
 *       404:
 *         description: User not found
 *       500:
 *         description: Unable to delete user
 */
router.delete('/users/:id', requireApiLogin, deleteUser);

export default router;
