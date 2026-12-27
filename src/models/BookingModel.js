import mongoose from "mongoose";

const bookingSchema = new mongoose.Schema(
    {
        bookingRef: {
            type: String,
            required: true,
            unique: true,
            trim: true,
        },
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
        event: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Event",
            required: true,
        },
        // Snapshot of event details at booking time (keeps history intact even if event changes/deletes)
        eventSnapshot: {
            title: { type: String, required: true },
            category: { type: String, default: "" },
            startDate: { type: String, default: "" },
            startTime: { type: String, default: "" },
            location: { type: String, default: "" },
            price: { type: Number, required: true },
            imageUrl: { type: String, default: "" },
        },
        quantity: {
            type: Number,
            required: true,
            min: [1, "Quantity must be at least 1"],
            max: [20, "Maximum 20 tickets per booking"],
        },
        totalAmount: {
            type: Number,
            required: true,
            min: 0,
        },
        paymentStatus: {
            type: String,
            enum: ["paid", "open", "failed"],
            required: true,
        },
        bookingStatus: {
            type: String,
            enum: ["confirmed", "cancelled"],
            default: "confirmed",
        },
        transactionId: {
            type: String,
            required: true,
            trim: true,
        },
    },
    { timestamps: true }
);

const Booking = mongoose.model("Booking", bookingSchema);

export default Booking;
