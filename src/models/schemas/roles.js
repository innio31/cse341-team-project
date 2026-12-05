import mongoose from "mongoose";

const roleSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            enum: ["customer", "admin"],
            unique: true,
            required: true,
            trim: true,
            lowercase: true,
        },
    },
    {
        timestamps: true,
    }
);

const Role = mongoose.model("Role", roleSchema, "roles");

export default Role;