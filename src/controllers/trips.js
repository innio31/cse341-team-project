import {
  getTripById as findTripById,
  getPaginatedTrips,
  getTripFilterOptions
} from '../models/trips.js';
 
const DEFAULT_PAGE = 1;
const DEFAULT_LIMIT = 10;
const MAX_LIMIT = 50;
const DEFAULT_SORT = 'name';
const DEFAULT_ORDER = 'asc';
const MAX_SEARCH_LENGTH = 100;
const ALLOWED_SORT_FIELDS = ['name', 'region', 'bestSeason', 'distance'];
const ALLOWED_ORDERS = ['asc', 'desc'];
const ALLOWED_REGIONS = ['central', 'hokkaido', 'kansai', 'northern'];
const ALLOWED_SEASONS = ['spring', 'summer', 'autumn', 'winter'];

const escapeRegex = (value) => {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
};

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
      if (typeof req.query.sort !== 'string' || !ALLOWED_SORT_FIELDS.includes(req.query.sort.trim())) {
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
        typeof req.query.order === 'string' ? req.query.order.trim().toLowerCase() : '';
      if (!ALLOWED_ORDERS.includes(normalizedOrder)) {
        errors.push({
          field: 'order',
          message: `order must be one of: ${ALLOWED_ORDERS.join(', ')}.`
        });
      } else {
        order = normalizedOrder;
      }
    }

    const filter = {};
    let region = null;
    if (req.query.region !== undefined) {
      if (typeof req.query.region !== 'string') {
        errors.push({
          field: 'region',
          message: 'region must be a single string.'
        });
      } else {
        const normalizedRegion = req.query.region.trim().toLowerCase();
        if (normalizedRegion && normalizedRegion !== 'all') {
          if (!ALLOWED_REGIONS.includes(normalizedRegion)) {
            errors.push({
              field: 'region',
              message: `region must be one of: ${ALLOWED_REGIONS.join(', ')} (or all).`
            });
          } else {
            region = normalizedRegion;
            filter.region = region;
          }
        }
      }
    }

    let season = null;
    if (req.query.season !== undefined) {
      if (typeof req.query.season !== 'string') {
        errors.push({
          field: 'season',
          message: 'season must be a single string.'
        });
      } else {
        const normalizedSeason = req.query.season.trim().toLowerCase();
        if (normalizedSeason && normalizedSeason !== 'all') {
          if (!ALLOWED_SEASONS.includes(normalizedSeason)) {
            errors.push({
              field: 'season',
              message: `season must be one of: ${ALLOWED_SEASONS.join(', ')} (or all).`
            });
          } else {
            season = normalizedSeason;
            filter.bestSeason = season;
          }
        }
      }
    }

    let q = null;
    if (req.query.q !== undefined) {
      if (typeof req.query.q !== 'string') {
        errors.push({
          field: 'q',
          message: 'Search text must be a single string.'
        });
      } else {
        const searchText = req.query.q.trim();
        if (!searchText || searchText.length > MAX_SEARCH_LENGTH) {
          errors.push({
            field: 'q',
            message: `Search text must be between 1 and ${MAX_SEARCH_LENGTH} characters.`
          });
        } else {
          q = searchText;
          const regex = new RegExp(escapeRegex(q), 'i');
          filter.$or = [{ name: regex }, { description: regex }];
        }
      }
    }

    if (errors.length > 0) {
      return res.status(400).json({ errors });
    }

    const [{ trips, totalItems }, availableFilters] = await Promise.all([
      getPaginatedTrips({
        filter,
        page,
        limit,
        sort,
        order: order === 'desc' ? -1 : 1
      }),
      getTripFilterOptions()
    ]);

    const totalPages = totalItems === 0 ? 0 : Math.ceil(totalItems / limit);

    return res.status(200).json({
      data: trips,
      query: {
        q,
        region,
        season
      },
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
      },
      availableFilters
    });
  } catch (error) {
    console.error('Error fetching trips:', error);
    return res.status(500).json({
      error: 'Failed to fetch trips'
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
    details.schedules = await getDb().collection('schedules').find({ tripId }).toArray();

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
