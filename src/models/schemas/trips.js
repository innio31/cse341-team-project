import mongoose from "mongoose";

const tripSchema = new mongoose.Schema(
    {
        id: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },
        name: {
            type: String,
            required: true,
            trim: true,
        },
        description: {
            type: String,
            required: false,
            trim: true,
        },
        // Add other fields here if they exist in your database (e.g., price, duration, imageUrl)
    },
    {
        timestamps: true,
    }
);

const trip = mongoose.model("Trip", tripSchema, "trips");

export default trip;