import mongoose from "mongoose";
import Category from "../models/CategoryModel.js";
import cloudinary, { formatErrorMessage, uploadToCloudinary } from "../utils/cloudinary.js";

const toSlug = (text) =>
    String(text)
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-+|-+$/g, "");

const deleteCloudinaryImage = async (publicId) => {
    if (!publicId) return;
    try {
        await cloudinary.uploader.destroy(publicId);
    } catch (err) {
        console.warn("Failed to delete old Cloudinary category image:", err.message);
    }
};

export const getPublicCategories = async (req, res) => {
    try {
        const categories = await Category.find({}).sort({ createdAt: 1 });
        return res.status(200).json({
            success: true,
            count: categories.length,
            data: categories,
        });
    } catch (error) {
        console.error("Get public categories error:", error);
        return res.status(500).json({
            success: false,
            message: "Server error",
            error: error.message,
        });
    }
};

export const getAllCategories = async (req, res) => {
    try {
        const categories = await Category.find({}).sort({ createdAt: 1 });
        return res.status(200).json({
            success: true,
            count: categories.length,
            data: categories,
        });
    } catch (error) {
        console.error("Get all categories error:", error);
        return res.status(500).json({
            success: false,
            message: "Server error",
            error: error.message,
        });
    }
};

export const createCategory = async (req, res) => {
    try {
        const { name, description } = req.body ?? {};
        if (!name || !String(name).trim()) {
            return res.status(400).json({
                success: false,
                message: "Category name is required",
            });
        }

        const cleanName = String(name).trim();
        const slug = toSlug(cleanName);
        if (!slug) {
            return res.status(400).json({
                success: false,
                message: "Category name must contain letters or numbers",
            });
        }

        const existing = await Category.findOne({ slug });
        if (existing) {
            return res.status(409).json({
                success: false,
                message: "Category already exists",
            });
        }

        let image = { url: "", public_id: "" };
        if (req.file) {
            const cloudRes = await uploadToCloudinary(req.file.buffer, "event/categories");
            image = {
                url: cloudRes.secure_url,
                public_id: cloudRes.public_id,
            };
        }

        const category = await Category.create({
            name: cleanName,
            slug,
            description: description ? String(description).trim() : "",
            image,
        });

        return res.status(201).json({
            success: true,
            message: "Category created successfully",
            data: category,
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Category already exists",
            });
        }
        if (error.name === "ValidationError") {
            return res.status(400).json({
                success: false,
                message: error.message,
            });
        }
        console.error("Create category error:", error);
        return res.status(500).json({
            success: false,
            message: "Server error",
            error: formatErrorMessage(error),
        });
    }
};

export const updateCategory = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid category ID",
            });
        }

        const category = await Category.findById(id);
        if (!category) {
            return res.status(404).json({
                success: false,
                message: "Category not found",
            });
        }

        const { name, description } = req.body ?? {};
        if (name !== undefined) {
            const cleanName = String(name).trim();
            const slug = toSlug(cleanName);
            if (!cleanName || !slug) {
                return res.status(400).json({
                    success: false,
                    message: "Category name must contain letters or numbers",
                });
            }

            const duplicate = await Category.findOne({ slug, _id: { $ne: id } });
            if (duplicate) {
                return res.status(409).json({
                    success: false,
                    message: "Another category with this name already exists",
                });
            }

            category.name = cleanName;
            category.slug = slug;
        }

        if (description !== undefined) {
            category.description = String(description).trim();
        }

        if (req.file) {
            const cloudRes = await uploadToCloudinary(req.file.buffer, "event/categories");
            const oldPublicId = category.image?.public_id;
            category.image = {
                url: cloudRes.secure_url,
                public_id: cloudRes.public_id,
            };
            await deleteCloudinaryImage(oldPublicId);
        }

        await category.save();

        return res.status(200).json({
            success: true,
            message: "Category updated successfully",
            data: category,
        });
    } catch (error) {
        if (error.code === 11000) {
            return res.status(409).json({
                success: false,
                message: "Another category with this name already exists",
            });
        }
        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).json({
                success: false,
                message: error.message,
            });
        }
        console.error("Update category error:", error);
        return res.status(500).json({
            success: false,
            message: "Server error",
            error: formatErrorMessage(error),
        });
    }
};

export const deleteCategory = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid category ID",
            });
        }

        const category = await Category.findByIdAndDelete(id);
        if (!category) {
            return res.status(404).json({
                success: false,
                message: "Category not found",
            });
        }

        await deleteCloudinaryImage(category.image?.public_id);

        return res.status(200).json({
            success: true,
            message: "Category deleted successfully",
            data: category,
        });
    } catch (error) {
        console.error("Delete category error:", error);
        return res.status(500).json({
            success: false,
            message: "Server error",
            error: formatErrorMessage(error),
        });
    }
};
