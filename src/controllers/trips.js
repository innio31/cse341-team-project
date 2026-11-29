import {
    getTripById as findTripById,
    getAllTrips as findAllTrips,
} from "../models/trips.js";

// ==========================================
// API Controllers
// ==========================================

export async function getTripById(req, res) {
    try {
        const { id } = req.params;
        const trip = await findTripById(id);

        if (!trip) {
            return res.status(404).json({
                error: "Trip not found",
            });
        }

        return res.status(200).json(trip);
    } catch (error) {
        console.error("Error fetching trip:", error);
        return res.status(500).json({
            error: "Failed to fetch trip",
        });
    }
}

export async function getAllTrips(req, res) {
    try {
        const trips = await findAllTrips();
        return res.status(200).json(trips);
    } catch (error) {
        console.error("Error fetching trips:", error);
        return res.status(500).json({
            error: "Failed to fetch trips",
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
            return res.status(404).send("Trip Not Found");
        }

        // Keeping the schedules fetch for now until Feature Set 2 is fully merged
        const { getDb } = await import("../db/connect.js");
        details.schedules = await getDb().collection("schedules").find({ tripId }).toArray();

        res.render("trips/details", {
            title: "Trip Details",
            details,
        });
    } catch (error) {
        console.error("Error rendering trip details:", error);
        res.status(500).send("Server Error");
    }
}

export function renderTripList(req, res) {
    res.render("trips/list", {
        title: "Scenic Train Trips",
    });
}