import mongoose from "mongoose";

const gallerySchema = new mongoose.Schema(
    {
        title: {
            type: String,
            required: [true, "Title is required"],
            trim: true,
        },
        category: {
            type: String,
            required: [true, "Category is required"],
            trim: true,
            lowercase: true,
        },
        images: {
            type: String,
            required: [true, "Images are required"],
        },
        public_id: {
            type: String,
            default: "",
        },
    },
    { timestamps: true }
);

export default mongoose.model("Gallery", gallerySchema);
