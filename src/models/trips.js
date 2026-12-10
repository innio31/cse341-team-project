import trip from './schemas/trips.js';

export async function getTripById(id) {
  return trip.findOne({ id }).lean();
}

export async function getAllTrips() {
  return trip.find({}).lean();
}

/**
 * Retrieve a paginated and sorted slice of trips along with total matching count.
 * @param {object} options
 * @param {object} [options.filter]
 * @param {number} [options.page]
 * @param {number} [options.limit]
 * @param {string} [options.sort]
 * @param {number} [options.order]
 */
export async function getPaginatedTrips({
  filter = {},
  page = 1,
  limit = 10,
  sort = 'name',
  order = 1
} = {}) {
  const skip = (page - 1) * limit;
  const sortOptions = { [sort]: order, _id: 1 };

  const [trips, totalItems] = await Promise.all([
    trip.find(filter).sort(sortOptions).skip(skip).limit(limit).lean(),
    trip.countDocuments(filter)
  ]);

  return { trips, totalItems };
}

export async function createTrip(tripData) {
  const newTrip = new trip(tripData);
  return newTrip.save();
}

export async function updateTrip(id, tripData) {
  return trip.findOneAndUpdate(
    { id },
    { $set: tripData },
    {
      returnDocument: 'after',
      runValidators: true,
      lean: true
    }
  );
}

export async function deleteTrip(id) {
  return trip.findOneAndDelete({ id });
}