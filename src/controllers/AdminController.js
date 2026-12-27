import mongoose from "mongoose";
import Gallery from "../models/AdminModel.js";
import cloudinary, { formatErrorMessage, uploadToCloudinary } from "../utils/cloudinary.js";

const escapeRegex = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

const deleteCloudinaryImage = async (publicId) => {
    if (!publicId) return;
    try {
        await cloudinary.uploader.destroy(publicId);
    } catch (err) {
        console.warn("Failed to delete old Cloudinary gallery image:", err.message);
    }
};

export const addGallery = async (req, res) => {
    try {
        const { title, category } = req.body ?? {};

        if (!title?.trim() || !category?.trim()) {
            return res.status(400).json({
                success: false,
                message: "Title and category are required",
            });
        }

        if (!req.file) {
            return res.status(400).json({
                success: false,
                message: "Image file is required",
            });
        }

        const result = await uploadToCloudinary(req.file.buffer, "event_gallery");

        const newItem = await Gallery.create({
            title: title.trim(),
            category: category.trim().toLowerCase(),
            images: result.secure_url,
            public_id: result.public_id || "",
        });

        return res.status(201).json({
            success: true,
            message: "Gallery item added successfully",
            data: newItem,
        });
    } catch (error) {
        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: error.message,
            });
        }
        console.error("Add gallery error:", error);
        return res.status(500).json({
            success: false,
            message: "Server error",
            error: formatErrorMessage(error),
        });
    }
};

export const getGalleries = async (req, res) => {
    try {
        const filter = {};
        if (req.query.category?.trim() && req.query.category.trim().toLowerCase() !== "all") {
            filter.category = {
                $regex: new RegExp(`^${escapeRegex(req.query.category.trim())}$`, "i"),
            };
        }

        const data = await Gallery.find(filter).sort({ createdAt: -1 });
        return res.status(200).json({
            success: true,
            count: data.length,
            data,
        });
    } catch (error) {
        console.error("Get galleries error:", error);
        return res.status(500).json({
            success: false,
            message: "Server error",
            error: formatErrorMessage(error),
        });
    }
};

export const updateGallery = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid gallery ID",
            });
        }

        const item = await Gallery.findById(id);
        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Gallery item not found",
            });
        }

        const { title, category } = req.body ?? {};
        if (title !== undefined) {
            if (!title.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Title cannot be empty",
                });
            }
            item.title = title.trim();
        }
        if (category !== undefined) {
            if (!category.trim()) {
                return res.status(400).json({
                    success: false,
                    message: "Category cannot be empty",
                });
            }
            item.category = category.trim().toLowerCase();
        }

        if (req.file) {
            const result = await uploadToCloudinary(req.file.buffer, "event_gallery");
            const oldPublicId = item.public_id;
            item.images = result.secure_url;
            item.public_id = result.public_id || "";
            await deleteCloudinaryImage(oldPublicId);
        }

        await item.save();

        return res.status(200).json({
            success: true,
            message: "Gallery item updated successfully",
            data: item,
        });
    } catch (error) {
        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: error.message,
            });
        }
        console.error("Update gallery error:", error);
        return res.status(500).json({
            success: false,
            message: "Server error",
            error: formatErrorMessage(error),
        });
    }
};

export const deleteGallery = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid gallery ID",
            });
        }

        const item = await Gallery.findByIdAndDelete(id);
        if (!item) {
            return res.status(404).json({
                success: false,
                message: "Gallery item not found",
            });
        }

        await deleteCloudinaryImage(item.public_id);

        return res.status(200).json({
            success: true,
            message: "Gallery item deleted successfully",
            data: item,
        });
    } catch (error) {
        console.error("Delete gallery error:", error);
        return res.status(500).json({
            success: false,
            message: "Server error",
            error: formatErrorMessage(error),
        });
    }
};
