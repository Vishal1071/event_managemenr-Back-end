import Contact from "../models/UserContact.js";
import { formatErrorMessage } from "../utils/cloudinary.js";

export const contact = async (req, res) => {
    try {
        const { fullname, email, phonenumber, messege } = req.body ?? {};

        if (!fullname?.trim() || !email?.trim() || phonenumber === undefined || phonenumber === "" || !messege?.trim()) {
            return res.status(400).json({ message: "All fields are require" });
        }

        const numericPhone = Number(String(phonenumber).replace(/[\s+-]/g, ""));
        if (Number.isNaN(numericPhone) || numericPhone <= 0) {
            return res.status(400).json({ message: "Please enter a valid numeric phone number" });
        }

        const newContact = new Contact({
            fullname: fullname.trim(),
            email: email.trim(),
            phonenumber: numericPhone,
            messege: messege.trim(),
        });

        await newContact.save();

        return res.status(201).json({
            message: "Contact form submitted successfully!",
            contact: newContact,
        });
    } catch (error) {
        if (error.name === "ValidationError" || error.name === "CastError") {
            return res.status(400).json({ message: error.message });
        }
        console.error("while Error in contact", error);
        return res.status(500).json({
            message: "Internal Server Error",
            error: formatErrorMessage(error),
        });
    }
};

export const getAllContact = async (req, res) => {
    try {
        const contacts = await Contact.find({}).sort({ createdAt: -1 });
        return res.status(200).json({
            success: true,
            data: contacts,
            message: "All contact Fetched Successfully",
        });
    } catch (error) {
        console.error("Error fetching contacts:", error);
        return res.status(500).json({
            success: false,
            message: "Server error",
            error: formatErrorMessage(error),
        });
    }
};
