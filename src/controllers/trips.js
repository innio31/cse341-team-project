
import {
  getTripById as findTripById,
  getPaginatedTrips,
  createTrip as saveTrip,
  updateTrip as modifyTrip,
  deleteTrip as removeTrip
} from '../models/trips.js';

const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;
const DEFAULT_SORT = 'name';
const DEFAULT_ORDER = 'asc';
const ALLOWED_SORT_FIELDS = ['name', 'region', 'bestSeason', 'distance'];
const ALLOWED_ORDERS = ['asc', 'desc'];

const parsePositiveInteger = (value, defaultValue) => {
  if (value === undefined) {
    return defaultValue;
  }

  if (typeof value !== 'string') {
    return null;
  }

  const trimmed = value.trim();
  if (!/^\d+$/.test(trimmed)) {
    return null;
  }

  const parsed = Number.parseInt(trimmed, 10);
  if (!Number.isSafeInteger(parsed) || parsed < 1) {
    return null;
  }

  return parsed;
};

// ==========================================
// API Controllers
// ==========================================

export async function getTripById(req, res) {
  try {
    const { id } = req.params;
    const trip = await findTripById(id);

    if (!trip) {
      return res.status(404).json({
        error: 'Trip not found'
      });
    }

    return res.status(200).json(trip);
  } catch (error) {
    console.error('Error fetching trip:', error);
    return res.status(500).json({
      error: 'Failed to fetch trip'
    });
  }
}

export async function getAllTrips(req, res) {
  try {
    const errors = [];

    const page = parsePositiveInteger(req.query.page, DEFAULT_PAGE);
    if (page === null) {
      errors.push({
        field: 'page',
        message: 'page must be a positive integer greater than or equal to 1.'
      });
    }

    const limit = parsePositiveInteger(req.query.limit, DEFAULT_LIMIT);
    if (limit === null || limit > MAX_LIMIT) {
      errors.push({
        field: 'limit',
        message: `limit must be an integer between 1 and ${MAX_LIMIT}.`
      });
    }

    let sort = DEFAULT_SORT;
    if (req.query.sort !== undefined) {
      if (
        typeof req.query.sort !== 'string' ||
        !ALLOWED_SORT_FIELDS.includes(req.query.sort.trim())
      ) {
        errors.push({
          field: 'sort',
          message: `sort must be one of: ${ALLOWED_SORT_FIELDS.join(', ')}.`
        });
      } else {
        sort = req.query.sort.trim();
      }
    }

    let order = DEFAULT_ORDER;
    if (req.query.order !== undefined) {
      const normalizedOrder =
        typeof req.query.order === 'string'
          ? req.query.order.trim().toLowerCase()
          : '';

      if (!ALLOWED_ORDERS.includes(normalizedOrder)) {
        errors.push({
          field: 'order',
          message: `order must be one of: ${ALLOWED_ORDERS.join(', ')}.`
        });
      } else {
        order = normalizedOrder;
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({ errors });
    }

    const { trips, totalItems } = await getPaginatedTrips({
      filter: {},
      page,
      limit,
      sort,
      order: order === 'desc' ? -1 : 1
    });

    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / limit);

    return res.status(200).json({
      data: trips,
      pagination: {
        page,
        limit,
        totalItems,
        totalPages,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1
      },
      sort: {
        field: sort,
        order
      }
    });
  } catch (error) {
    console.error('Error fetching trips:', error);
    return res.status(500).json({
      error: 'Failed to fetch trips'
    });
  }
}

export async function createTrip(req, res) {
  try {
    const { id, name } = req.body;

    if (
      typeof id !== 'string' ||
      !id.trim() ||
      typeof name !== 'string' ||
      !name.trim()
    ) {
      return res.status(400).json({
        error: 'Trip id and name are required.'
      });
    }

    const existingTrip = await findTripById(id.trim());

    if (existingTrip) {
      return res.status(409).json({
        error: 'A trip with this id already exists.'
      });
    }

    const newTrip = await saveTrip({
      ...req.body,
      id: id.trim(),
      name: name.trim()
    });

    return res.status(201).json(newTrip);
  } catch (error) {
    console.error('Error creating trip:', error);

    if (error.code === 11000) {
      return res.status(409).json({
        error: 'A trip with this id already exists.'
      });
    }

    return res.status(500).json({
      error: 'Failed to create trip'
    });
  }
}

export async function updateTrip(req, res) {
  try {
    const { id } = req.params;
    const updates = { ...req.body };

    delete updates._id;
    delete updates.__v;
    delete updates.id;

    if (
      updates.name !== undefined &&
      (typeof updates.name !== 'string' || !updates.name.trim())
    ) {
      return res.status(400).json({
        error: 'Trip name must be a non-empty string.'
      });
    }

    if (typeof updates.name === 'string') {
      updates.name = updates.name.trim();
    }

    const updatedTrip = await modifyTrip(id, updates);

    if (!updatedTrip) {
      return res.status(404).json({
        error: 'Trip not found'
      });
    }

    return res.status(200).json(updatedTrip);
  } catch (error) {
    console.error('Error updating trip:', error);
    return res.status(500).json({
      error: 'Failed to update trip'
    });
  }
}

export async function deleteTrip(req, res) {
  try {
    const { id } = req.params;
    const deletedTrip = await removeTrip(id);

    if (!deletedTrip) {
      return res.status(404).json({
        error: 'Trip not found'
      });
    }

    return res.status(200).json({
      message: 'Trip deleted successfully',
      data: deletedTrip
    });
  } catch (error) {
    console.error('Error deleting trip:', error);
    return res.status(500).json({
      error: 'Failed to delete trip'
    });
  }
}

// ==========================================
// EJS Controllers
// ==========================================

export async function renderTripDetails(req, res) {
  try {
    const { tripId } = req.params;
    const details = await findTripById(tripId);

    if (!details) {
      return res.status(404).send('Trip Not Found');
    }

    const { getDb } = await import('../db/connect.js');
    details.schedules = await getDb()
      .collection('schedules')
      .find({ tripId })
      .toArray();

    return res.render('trips/details', {
      title: 'Trip Details',
      details
    });
  } catch (error) {
    console.error('Error rendering trip details:', error);
    return res.status(500).send('Server Error');
  }
}

export function renderTripList(req, res) {
  return res.render('trips/list', {
    title: 'Scenic Train Trips'
  });
}
