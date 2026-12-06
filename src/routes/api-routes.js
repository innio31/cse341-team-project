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
