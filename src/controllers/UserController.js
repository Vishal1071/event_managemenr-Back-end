import mongoose from "mongoose";
import User from "../models/UserModel.js";
import bcrypt from "bcrypt";
import cloudinary, { formatErrorMessage, uploadToCloudinary } from "../utils/cloudinary.js";

const stripPassword = (userDoc) => {
    if (!userDoc) return null;
    const obj = typeof userDoc.toObject === "function" ? userDoc.toObject() : { ...userDoc };
    delete obj.password;
    return obj;
};

export const register = async (req, res) => {
    try {
        const { name, email, password, phone, gender } = req.body ?? {};

        if (!name?.trim() || !email?.trim() || !password) {
            return res.status(400).json({ message: "All fields are require" });
        }

        const cleanEmail = email.trim();
        const existingUser = await User.findOne({ email: cleanEmail });
        if (existingUser) {
            return res.status(400).json({ message: "User Already Exists" });
        }

        const hashedPassword = await bcrypt.hash(password, 10);

        const userData = {
            name: name.trim(),
            email: cleanEmail,
            password: hashedPassword,
            phone: phone ?? "",
        };
        if (gender && gender.trim() !== "") {
            userData.gender = gender.trim();
        }

        const user = new User(userData);
        await user.save();

        return res.status(201).json({
            message: "User Registered successfully",
            user: stripPassword(user),
        });
    } catch (error) {
        if (error.name === "ValidationError") {
            return res.status(400).json({ message: error.message });
        }
        console.error("while Error in code", error);
        return res.status(500).json({
            message: "Internal Server Error",
            error: formatErrorMessage(error),
        });
    }
};

export const login = async (req, res) => {
    try {
        const { email, password } = req.body ?? {};

        if (!email || !password) {
            return res.status(400).json({ message: "All fields are required" });
        }

        const user = await User.findOne({ email });
        if (!user) {
            console.log("❌ User not found");
            return res.status(400).json({ message: "User not found" });
        }

        console.log("✅ User found:", user.email, "Role:", user.role);

        const isMatch = await bcrypt.compare(password, user.password);
        console.log("Password match:", isMatch);
        if (!isMatch) {
            return res.status(400).json({ message: "invalid password" });
        }

        const userData = stripPassword(user);
        const accessToken = user.generateAccessToken();

        return res.status(200).json({
            message: "Login successfuly",
            user: userData,
            accessToken,
        });
    } catch (error) {
        console.error("Login error", error);
        return res.status(500).json({
            message: "Internal server error",
            error: formatErrorMessage(error),
        });
    }
};

export const getAllUsers = async (req, res) => {
    try {
        const users = await User.find({}).select("-password");
        return res.status(200).json({
            success: true,
            data: users,
            message: "All User Fetched Successfully",
        });
    } catch (error) {
        return res.status(500).json({
            message: "Server error",
            error: formatErrorMessage(error),
        });
    }
};

export const updateUser = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "Invalid user ID" });
        }

        const loggedInUser = req.user;
        if (loggedInUser.role !== "admin" && loggedInUser._id.toString() !== id) {
            return res.status(403).json({
                message: "Unauthorized: You can only update your own profile",
            });
        }

        const { name, email, password, gender, phone } = req.body ?? {};
        const updatedData = {};
        if (name !== undefined) updatedData.name = name;
        if (email !== undefined) updatedData.email = email;
        if (phone !== undefined) updatedData.phone = phone;
        if (gender !== undefined && gender !== "") updatedData.gender = gender;
        if (password) {
            updatedData.password = await bcrypt.hash(password, 10);
        }

        const user = await User.findByIdAndUpdate(id, updatedData, {
            new: true,
            runValidators: true,
        }).select("-password");

        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        return res.status(200).json({ message: "User updated successfully", user });
    } catch (error) {
        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).json({ message: error.message });
        }
        if (error.code === 11000) {
            return res.status(409).json({ message: "Email already in use" });
        }
        console.error("Error updating user:", error);
        return res.status(500).json({
            message: "Server error",
            error: formatErrorMessage(error),
        });
    }
};

export const deleteUser = async (req, res) => {
    try {
        const { id } = req.params;
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({ message: "Invalid user ID" });
        }

        const user = await User.findByIdAndDelete(id);
        if (!user) {
            return res.status(404).json({ message: "USer not found" });
        }

        if (user.avatar?.public_id) {
            try {
                await cloudinary.uploader.destroy(user.avatar.public_id);
            } catch (err) {
                console.warn("⚠️ Failed to delete user Cloudinary avatar:", err.message);
            }
        }

        return res.status(200).json({ message: "User Deleted successfully" });
    } catch (error) {
        console.error("Error Deleting USer ", error);
        return res.status(500).json({
            message: "Server error",
            error: formatErrorMessage(error),
        });
    }
};

export const getProfile = async (req, res) => {
    try {
        const userId = req.user?._id;
        if (!userId) return res.status(400).json({ message: "Invalid token payload" });

        const user = await User.findById(userId).select("-password");
        if (!user) return res.status(404).json({ message: "User not found" });

        return res.status(200).json({ user });
    } catch (error) {
        console.error("Error fetching profile", error);
        return res.status(500).json({
            message: "Server error",
            error: formatErrorMessage(error),
        });
    }
};

export const uploadProfilepic = async (req, res) => {
    try {
        // USER MUST COME FROM JWT, NEVER FROM req.body
        const userId = req.user?._id;

        if (!req.file) {
            return res.status(400).json({ message: "No file uploaded" });
        }

        const user = await User.findById(userId);
        if (!user) {
            return res.status(404).json({ message: "User not found" });
        }

        // Upload new avatar
        const cloudRes = await uploadToCloudinary(req.file.buffer, "event/users");

        // Delete old avatar if exists
        if (user.avatar?.public_id) {
            try {
                await cloudinary.uploader.destroy(user.avatar.public_id);
            } catch (err) {
                console.warn("⚠️ Failed to delete old Cloudinary image:", err.message);
            }
        }

        // Update user avatar
        user.avatar = {
            url: cloudRes.secure_url,
            public_id: cloudRes.public_id,
        };

        await user.save();

        return res.json({
            message: "Profile picture updated successfully",
            avatar: user.avatar,
        });
    } catch (error) {
        console.error("Upload Profile Error:", error);
        return res.status(500).json({
            message: "Server error",
            error: formatErrorMessage(error),
        });
    }
};
