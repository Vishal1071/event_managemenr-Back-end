import express from "express";
import {
    createBooking,
    getMyBookings,
    getAllBookings,
} from "../controllers/BookingController.js";
import { verifyToken, isAdmin } from "../middleware/auth.js";

const bookingRouter = express.Router();

// Authenticated user routes
bookingRouter.post("/create", verifyToken, createBooking);
bookingRouter.get("/myBookings", verifyToken, getMyBookings);

// Admin-only route
bookingRouter.get("/getAll", verifyToken, isAdmin, getAllBookings);

export default bookingRouter;
