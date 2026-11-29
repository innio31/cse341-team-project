import trip from "./schemas/trips.js";

export async function getTripById(id) {
    // Using findOne({ id }) because the schema uses a custom string 'id' instead of MongoDB's _id
    return trip.findOne({ id }).lean();
}

export async function getAllTrips() {
    return trip.find({}).lean();
}