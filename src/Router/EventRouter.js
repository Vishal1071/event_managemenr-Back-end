import express from "express";
import {
    createEvent,
    getAllEvents,
    getEventById,
    getPublicEvents,
    getPublicEventById,
    updateEvent,
    deleteEvent,
} from "../controllers/EventController.js";
import { verifyToken, isAdmin } from "../middleware/auth.js";
import upload from "../middleware/multer.js";

const eventRouter = express.Router();

// Public read routes (for user-facing event pages; excludes createdBy)
// Defined before /:id so "public" is never matched as an event ID
eventRouter.get("/public", getPublicEvents);
eventRouter.get("/public/:id", getPublicEventById);

// Admin-only CRUD routes
eventRouter.post("/create", verifyToken, isAdmin, upload.single("file"), createEvent);
eventRouter.get("/getAll", verifyToken, isAdmin, getAllEvents);
eventRouter.get("/:id", verifyToken, isAdmin, getEventById);
eventRouter.put("/update/:id", verifyToken, isAdmin, upload.single("file"), updateEvent);
eventRouter.delete("/delete/:id", verifyToken, isAdmin, deleteEvent);

export default eventRouter;
