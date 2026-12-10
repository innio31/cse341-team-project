
import { getBookingById } from "../models/bookings.js";

export default async (req, res) => {
    try {
        const { confirmationId } = req.params;

        // Use the Mongoose model to retrieve the booking.
        const confirmation = await getBookingById(confirmationId);

        if (!confirmation) {
            return res.status(404).send("Booking not found");
        }

        return res.render('trips/confirm', {
            title: 'Trip Confirmation',
            confirmation
        });
    } catch (error) {
        console.error("Error rendering confirmation:", error);
        return res.status(500).send("Server Error");
    }
};
