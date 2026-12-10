import { Router } from 'express';
import { getAllTrips, getTripById } from '../controllers/trips.js';
import { getAllBookings } from '../controllers/bookings.js';
import {
  getAllSchedules,
  getScheduleById,
  getSchedulesForTrip,
  getSchedulesForTripAndMonth
} from '../controllers/schedules.js';
import {
  getAllTicketClasses,
  getTicketClassesForDay
} from '../controllers/ticket-classes.js';
import {
  getUsers,
  updateUser,
  deleteUser
} from '../controllers/users.js';
import { requireApiLogin } from '../middleware/auth.js';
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

/**
 * @openapi
 * /api/trips:
 *   get:
 *     summary: Get a paginated, filterable, searchable, and sortable list of scenic train trips
 *     tags:
 *       - Trips
 *     parameters:
 *       - in: query
 *         name: page
 *         required: false
 *         description: Page number to retrieve (1-based)
 *         schema:
 *           type: integer
 *           default: 1
 *           minimum: 1
 *       - in: query
 *         name: limit
 *         required: false
 *         description: Number of trips to return per page (maximum 50)
 *         schema:
 *           type: integer
 *           default: 10
 *           minimum: 1
 *           maximum: 50
 *       - in: query
 *         name: region
 *         required: false
 *         description: Filter trips by region (case-insensitive; use "all" for no region filter)
 *         schema:
 *           type: string
 *           enum:
 *             - all
 *             - central
 *             - hokkaido
 *             - kansai
 *             - northern
 *       - in: query
 *         name: season
 *         required: false
 *         description: Filter trips by bestSeason (case-insensitive; use "all" for no season filter)
 *         schema:
 *           type: string
 *           enum:
 *             - all
 *             - spring
 *             - summer
 *             - autumn
 *             - winter
 *       - in: query
 *         name: q
 *         required: false
 *         description: Case-insensitive keyword search across trip names and descriptions (1 to 100 characters)
 *         schema:
 *           type: string
 *           minLength: 1
 *           maxLength: 100
 *       - in: query
 *         name: sort
 *         required: false
 *         description: Field to sort trips by
 *         schema:
 *           type: string
 *           default: name
 *           enum:
 *             - name
 *             - region
 *             - bestSeason
 *             - distance
 *       - in: query
 *         name: order
 *         required: false
 *         description: Sort direction
 *         schema:
 *           type: string
 *           default: asc
 *           enum:
 *             - asc
 *             - desc
 *     responses:
 *       200:
 *         description: Paginated trips list with applied query, pagination, sort, and available filter metadata
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 data:
 *                   type: array
 *                   items:
 *                     type: object
 *                 query:
 *                   type: object
 *                   properties:
 *                     q:
 *                       type: string
 *                       nullable: true
 *                     region:
 *                       type: string
 *                       nullable: true
 *                     season:
 *                       type: string
 *                       nullable: true
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     page:
 *                       type: integer
 *                     limit:
 *                       type: integer
 *                     totalItems:
 *                       type: integer
 *                     totalPages:
 *                       type: integer
 *                     hasNextPage:
 *                       type: boolean
 *                     hasPreviousPage:
 *                       type: boolean
 *                 sort:
 *                   type: object
 *                   properties:
 *                     field:
 *                       type: string
 *                     order:
 *                       type: string
 *                 availableFilters:
 *                   type: object
 *                   properties:
 *                     regions:
 *                       type: array
 *                       items:
 *                         type: string
 *                     seasons:
 *                       type: array
 *                       items:
 *                         type: string
 *       400:
 *         description: Invalid pagination, filter, search, or sort query parameters
 *       500:
 *         description: Failed to fetch trips
 */
router.get('/trips', getAllTrips);

/**
 * @openapi
 * /api/trips/{id}:
 *   get:
 *     summary: Get details for a single trip by its slug identifier
 *     tags:
 *       - Trips
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: Trip slug identifier
 *         schema:
 *           type: string
 *     responses:
 *       200:
 *         description: Trip details object
 *       404:
 *         description: Trip not found
 *       500:
 *         description: Failed to fetch trip
 */
router.get('/trips/:id', getTripById);

// ==========================================
// SCHEDULES API
// ==========================================

/**
 * @openapi
 * /api/schedules:
 *   get:
 *     summary: Get all train schedules sorted by numeric schedule id
 *     tags:
 *       - Schedules
 *     responses:
 *       200:
 *         description: Array of schedule objects
 *       500:
 *         description: Failed to fetch schedules
 */
router.get('/schedules', getAllSchedules);

/**
 * @openapi
 * /api/schedules/{id}:
 *   get:
 *     summary: Get a single train schedule by its numeric schedule id
 *     tags:
 *       - Schedules
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         description: Positive integer schedule identifier
 *         schema:
 *           type: integer
 *           minimum: 1
 *     responses:
 *       200:
 *         description: Schedule details object
 *       400:
 *         description: Invalid schedule id
 *       404:
 *         description: Schedule not found
 *       500:
 *         description: Failed to fetch schedule
 */
router.get('/schedules/:id', getScheduleById);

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

// ==========================================
// USERS API (Protected)
// ==========================================


/**
 * @openapi
 * /api/users:
 *   get:
 *     summary: Get a paginated list of users visible to the authenticated user
 *     description: Administrators can retrieve all users. Customers can retrieve only their own account.
 *     tags:
 *       - Users
 *     parameters:
 *       - in: query
 *         name: page
 *         required: false
 *         description: Page number (defaults to 1)
 *         schema:
 *           type: integer
 *           minimum: 1
 *           default: 1
 *       - in: query
 *         name: limit
 *         required: false
 *         description: Number of users per page (defaults to 10; maximum 10)
 *         schema:
 *           type: integer
 *           minimum: 1
 *           maximum: 10
 *           default: 10
 *     responses:
 *       200:
 *         description: Paginated list of safe user objects without passwordHash
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 users:
 *                   type: array
 *                   items:
 *                     type: object
 *                 pagination:
 *                   type: object
 *                   properties:
 *                     currentPage:
 *                       type: integer
 *                     perPage:
 *                       type: integer
 *                     totalItems:
 *                       type: integer
 *                     totalPages:
 *                       type: integer
 *                     hasNextPage:
 *                       type: boolean
 *                     hasPreviousPage:
 *                       type: boolean
 *       400:
 *         description: Invalid pagination parameters
 *       401:
 *         description: Authentication required
 *       404:
 *         description: User not found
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
 *         description: Duplicate username/email or attempt to demote the last remaining administrator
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
 *       409:
 *         description: Cannot delete the last remaining administrator
 *       500:
 *         description: Unable to delete user
 */
router.delete('/users/:id', requireApiLogin, deleteUser);

export default router;
