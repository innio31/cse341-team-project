import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
    {
        id: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },
        createdAt: {
            type: Date,
            default: Date.now,
        },
        // Other fields (passenger name, scheduleId, etc.) will be accepted 
        // automatically because of strict: false.
    },
    {
        timestamps: true,
        strict: false // Allows saving all the form data dynamically
    }
);

const booking = mongoose.model("Booking", bookingSchema, "bookings");

export default booking;