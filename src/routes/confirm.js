import { getBookingById } from "../models/bookings.js";

export default async (req, res) => {
    try {
        const { confirmationId } = req.params;

        // Use the new Mongoose model instead of the native driver
        const confirmation = await getBookingById(confirmationId);

        if (!confirmation) {
            return res.status(404).send("Booking not found");
        }

        res.render('trips/confirm', {
            title: 'Trip Confirmation',
            confirmation
        });
    } catch (error) {
        console.error("Error rendering confirmation:", error);
        res.status(500).send("Server Error");
    }
};