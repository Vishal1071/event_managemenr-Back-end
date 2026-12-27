import express from "express";
import {
    getPublicCategories,
    getAllCategories,
    createCategory,
    updateCategory,
    deleteCategory,
} from "../controllers/CategoryController.js";
import { verifyToken, isAdmin } from "../middleware/auth.js";
import upload from "../middleware/multer.js";

const categoryRouter = express.Router();

// Public read route (for user navbar dropdown and dynamic forms)
categoryRouter.get("/public", getPublicCategories);

// Admin-only CRUD routes
categoryRouter.get("/getAll", verifyToken, isAdmin, getAllCategories);
categoryRouter.post("/create", verifyToken, isAdmin, upload.single("file"), createCategory);
categoryRouter.put("/update/:id", verifyToken, isAdmin, upload.single("file"), updateCategory);
categoryRouter.delete("/delete/:id", verifyToken, isAdmin, deleteCategory);

export default categoryRouter;
