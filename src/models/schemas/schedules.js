import mongoose from "mongoose";

const scheduleSchema = new mongoose.Schema(
    {
        id: {
            type: Number,
            required: true,
            unique: true,
        },
        tripId: {
            type: String,
            required: true,
            index: true, // Good for performance since we query by tripId
        },
        month: {
            type: Number,
            required: true,
        },
    },
    {
        timestamps: true,
        strict: false // Accepts other fields like departureTime, etc.
    }
);

const schedule = mongoose.model("Schedule", scheduleSchema, "schedules");

export default schedule;