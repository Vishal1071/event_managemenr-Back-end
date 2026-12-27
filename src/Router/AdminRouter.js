import express from "express";
import {
    addGallery,
    getGalleries,
    updateGallery,
    deleteGallery,
} from "../controllers/AdminController.js";
import upload from "../middleware/multer.js";
import { verifyToken, isAdmin } from "../middleware/auth.js";

const router = express.Router();

// Public read route (supports optional ?category=<slug>)
router.get("/getGalleries", getGalleries);

// Admin-only CRUD routes
router.post("/addGallery", verifyToken, isAdmin, upload.single("file"), addGallery);
router.put("/updateGallery/:id", verifyToken, isAdmin, upload.single("file"), updateGallery);
router.delete("/deleteGallery/:id", verifyToken, isAdmin, deleteGallery);

export default router;
