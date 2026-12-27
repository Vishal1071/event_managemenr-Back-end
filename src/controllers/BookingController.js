import crypto from "node:crypto";
import mongoose from "mongoose";
import Booking from "../models/BookingModel.js";
import Event from "../models/EventModel.js";
import { formatErrorMessage } from "../utils/cloudinary.js";

const generateRef = (prefix) =>
    `${prefix}-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(3).toString("hex").toUpperCase()}`;

export const createBooking = async (req, res) => {
    try {
        const userId = req.user?._id;
        const { eventId, quantity = 1, paymentStatus } = req.body ?? {};

        if (!eventId || !mongoose.Types.ObjectId.isValid(eventId)) {
            return res.status(400).json({
                success: false,
                message: "Valid eventId is required",
            });
        }

        const qty = Number(quantity);
        if (!Number.isInteger(qty) || qty < 1 || qty > 20) {
            return res.status(400).json({
                success: false,
                message: "Quantity must be a whole number between 1 and 20",
            });
        }

        const normalizedStatus = String(paymentStatus || "").trim().toLowerCase();
        if (!["paid", "open", "failed"].includes(normalizedStatus)) {
            return res.status(400).json({
                success: false,
                message: "Payment status must be paid, open, or failed",
            });
        }

        const event = await Event.findById(eventId);
        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found",
            });
        }

        // Only confirm and store booking when payment succeeds ("paid")
        if (normalizedStatus !== "paid") {
            return res.status(400).json({
                success: false,
                paymentStatus: normalizedStatus,
                message:
                    normalizedStatus === "open"
                        ? "Payment was left open and not completed. Booking failed."
                        : "Payment failed. Booking was not completed.",
            });
        }

        const totalAmount = event.price * qty;

        const booking = await Booking.create({
            bookingRef: generateRef("BKG"),
            transactionId: generateRef("TXN"),
            user: userId,
            event: event._id,
            eventSnapshot: {
                title: event.title,
                category: event.category,
                startDate: event.startDate,
                startTime: event.startTime || "",
                location: event.location,
                price: event.price,
                imageUrl: event.image?.url || "",
            },
            quantity: qty,
            totalAmount,
            paymentStatus: "paid",
            bookingStatus: "confirmed",
        });

        return res.status(201).json({
            success: true,
            message: "Event booked successfully!",
            data: booking,
        });
    } catch (error) {
        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: error.message,
            });
        }
        console.error("Create booking error:", error);
        return res.status(500).json({
            success: false,
            message: "Server error",
            error: formatErrorMessage(error),
        });
    }
};

export const getMyBookings = async (req, res) => {
    try {
        const userId = req.user?._id;
        const bookings = await Booking.find({ user: userId })
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: bookings.length,
            data: bookings,
        });
    } catch (error) {
        console.error("Get my bookings error:", error);
        return res.status(500).json({
            success: false,
            message: "Server error",
            error: formatErrorMessage(error),
        });
    }
};

export const getAllBookings = async (req, res) => {
    try {
        const bookings = await Booking.find({})
            .populate("user", "name email phone avatar")
            .sort({ createdAt: -1 });

        const totalRevenue = bookings.reduce((sum, b) => sum + (b.totalAmount || 0), 0);
        const totalTickets = bookings.reduce((sum, b) => sum + (b.quantity || 0), 0);

        return res.status(200).json({
            success: true,
            count: bookings.length,
            totalRevenue,
            totalTickets,
            data: bookings,
        });
    } catch (error) {
        console.error("Get all bookings error:", error);
        return res.status(500).json({
            success: false,
            message: "Server error",
            error: formatErrorMessage(error),
        });
    }
};
