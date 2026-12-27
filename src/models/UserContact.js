import mongoose from "mongoose";

const contactSchema = new mongoose.Schema(
    {
        fullname: {
            type: String,
            required: [true, "name is require"],
            trim: true,
        },
        email: {
            type: String,
            required: [true, "email is must require"],
            trim: true,
        },
        phonenumber: {
            type: Number,
            required: [true, "phone number is require"],
        },
        messege: {
            type: String,
            required: [true, "messege is require"],
            trim: true,
        },
    },
    { timestamps: true }
);

const Contact = mongoose.model("Contact", contactSchema);
export default Contact;
