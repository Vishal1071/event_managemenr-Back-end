import mongoose from "mongoose";
import Event from "../models/EventModel.js";
import cloudinary, { formatErrorMessage, uploadToCloudinary } from "../utils/cloudinary.js";

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const deleteCloudinaryImage = async (publicId) => {
    if (!publicId) return;
    try {
        await cloudinary.uploader.destroy(publicId);
    } catch (err) {
        console.warn("Failed to delete old Cloudinary event image:", err.message);
    }
};

export const createEvent = async (req, res) => {
    try {
        const {
            title,
            startDate,
            endDate,
            startTime,
            endTime,
            price,
            category,
            location,
            description,
        } = req.body ?? {};

        if (!title || !startDate || price === undefined || price === "" || !category || !location) {
            return res.status(400).json({
                success: false,
                message: "title, startDate, price, category, and location are required",
            });
        }

        const numericPrice = Number(price);
        if (Number.isNaN(numericPrice) || numericPrice < 0) {
            return res.status(400).json({
                success: false,
                message: "Price must be a non-negative number",
            });
        }

        let image = { url: "", public_id: "" };
        if (req.file) {
            const cloudRes = await uploadToCloudinary(req.file.buffer, "event/events");
            image = {
                url: cloudRes.secure_url,
                public_id: cloudRes.public_id,
            };
        }

        const event = await Event.create({
            title,
            startDate,
            endDate: endDate ?? "",
            startTime: startTime ?? "",
            endTime: endTime ?? "",
            price: numericPrice,
            category,
            location,
            description: description ?? "",
            image,
            createdBy: req.user._id,
        });

        return res.status(201).json({
            success: true,
            message: "Event created successfully",
            data: event,
        });
    } catch (error) {
        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: error.message,
            });
        }
        console.error("Create event error:", error);
        return res.status(500).json({
            success: false,
            message: "Server error",
            error: formatErrorMessage(error),
        });
    }
};

export const getAllEvents = async (req, res) => {
    try {
        const filter = {};
        if (req.query.category?.trim()) {
            filter.category = {
                $regex: new RegExp(`^${escapeRegex(req.query.category.trim())}$`, "i"),
            };
        }

        const events = await Event.find(filter)
            .populate("createdBy", "name email")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: events.length,
            data: events,
        });
    } catch (error) {
        console.error("Get all events error:", error);
        return res.status(500).json({
            success: false,
            message: "Server error",
            error: error.message,
        });
    }
};

export const getPublicEvents = async (req, res) => {
    try {
        const filter = {};
        if (req.query.category?.trim()) {
            filter.category = {
                $regex: new RegExp(`^${escapeRegex(req.query.category.trim())}$`, "i"),
            };
        }

        const events = await Event.find(filter)
            .select("-createdBy")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            success: true,
            count: events.length,
            data: events,
        });
    } catch (error) {
        console.error("Get public events error:", error);
        return res.status(500).json({
            success: false,
            message: "Server error",
            error: error.message,
        });
    }
};

export const getPublicEventById = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid event ID",
            });
        }

        const event = await Event.findById(id).select("-createdBy");
        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found",
            });
        }

        return res.status(200).json({
            success: true,
            data: event,
        });
    } catch (error) {
        console.error("Get public event by ID error:", error);
        return res.status(500).json({
            success: false,
            message: "Server error",
            error: error.message,
        });
    }
};

export const getEventById = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid event ID",
            });
        }

        const event = await Event.findById(id).populate("createdBy", "name email");
        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found",
            });
        }

        return res.status(200).json({
            success: true,
            data: event,
        });
    } catch (error) {
        console.error("Get event by ID error:", error);
        return res.status(500).json({
            success: false,
            message: "Server error",
            error: error.message,
        });
    }
};

export const updateEvent = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid event ID",
            });
        }

        const event = await Event.findById(id);
        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found",
            });
        }

        const {
            title,
            startDate,
            endDate,
            startTime,
            endTime,
            price,
            category,
            location,
            description,
        } = req.body ?? {};

        const allowedUpdates = {
            title,
            startDate,
            endDate,
            startTime,
            endTime,
            category,
            location,
            description,
        };

        for (const [key, value] of Object.entries(allowedUpdates)) {
            if (value !== undefined) {
                event[key] = value;
            }
        }

        if (price !== undefined) {
            const numericPrice = Number(price);
            if (price === "" || Number.isNaN(numericPrice) || numericPrice < 0) {
                return res.status(400).json({
                    success: false,
                    message: "Price must be a non-negative number",
                });
            }
            event.price = numericPrice;
        }

        if (req.file) {
            const cloudRes = await uploadToCloudinary(req.file.buffer, "event/events");
            const oldPublicId = event.image?.public_id;
            event.image = {
                url: cloudRes.secure_url,
                public_id: cloudRes.public_id,
            };
            await deleteCloudinaryImage(oldPublicId);
        }

        await event.save();

        return res.status(200).json({
            success: true,
            message: "Event updated successfully",
            data: event,
        });
    } catch (error) {
        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: error.message,
            });
        }
        console.error("Update event error:", error);
        return res.status(500).json({
            success: false,
            message: "Server error",
            error: formatErrorMessage(error),
        });
    }
};

export const deleteEvent = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid event ID",
            });
        }

        const event = await Event.findByIdAndDelete(id);
        if (!event) {
            return res.status(404).json({
                success: false,
                message: "Event not found",
            });
        }

        await deleteCloudinaryImage(event.image?.public_id);

        return res.status(200).json({
            success: true,
            message: "Event deleted successfully",
            data: event,
        });
    } catch (error) {
        console.error("Delete event error:", error);
        return res.status(500).json({
            success: false,
            message: "Server error",
            error: formatErrorMessage(error),
        });
    }
};
