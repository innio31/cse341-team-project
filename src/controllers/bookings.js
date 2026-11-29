import {
    getAllBookings as findAllBookings,
    createBooking as saveBooking,
} from "../models/bookings.js";
import { generateConfirmationCode } from '../includes/helpers.js';
import { getTripById } from '../models/trips.js';
import { getDb } from '../db/connect.js';

// ==========================================
// API Controllers
// ==========================================

export async function getAllBookings(req, res) {
    try {
        const bookings = await findAllBookings();
        return res.status(200).json(bookings);
    } catch (error) {
        console.error("Error fetching bookings:", error);
        return res.status(500).json({
            error: "Failed to fetch bookings",
        });
    }
}

// ==========================================
// EJS Controllers
// ==========================================

export async function bookingPage(req, res) {
    try {
        const { scheduleId } = req.params;
        const db = getDb();

        const schedule = await db.collection('schedules').findOne({ id: Number(scheduleId) });
        if (!schedule) return res.status(404).send("Schedule not found");

        const trip = await getTripById(schedule.tripId);
        if (!trip) return res.status(404).send("Trip not found");

        const ticketClasses = await db.collection('ticketClasses').find({}).toArray();
        const ticketOptions = ticketClasses.map((ticketClass) => ({
            class: ticketClass.class,
            name: ticketClass.name,
            price: trip.distance * ticketClass.pricePerKm,
            amenities: ticketClass.amenities,
            description: ticketClass.description
        }));

        res.render('trips/book', {
            title: 'Book Trip',
            schedule,
            ticketOptions
        });
    } catch (error) {
        console.error("Error rendering booking page:", error);
        res.status(500).send("Server Error");
    }
}

export async function processBookingRequest(req, res) {
    try {
        const bookingData = {
            id: generateConfirmationCode(),
            createdAt: new Date().toISOString(),
            ...req.body
        };

        // Save to the new Mongoose model
        await saveBooking(bookingData);

        res.redirect(`/trips/confirmation/${bookingData.id}`);
    } catch (error) {
        console.error("Error processing booking:", error);
        res.status(500).send("Server Error processing booking");
    }
}
export function renderBookingsAdmin(req, res) {
    res.render("bookings", {
        title: "Bookings Admin",
    });
}