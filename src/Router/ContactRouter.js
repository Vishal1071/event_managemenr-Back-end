import express from "express";
import { contact, getAllContact } from "../controllers/UserContactController.js";
import { verifyToken, isAdmin } from "../middleware/auth.js";

const contactRouter = express.Router();

// send contact detail (public)
contactRouter.post("/contact", contact);

// get all contact list (admin only)
contactRouter.get("/getAllContact", verifyToken, isAdmin, getAllContact);

export default contactRouter;
