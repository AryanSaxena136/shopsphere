import express from "express";
import { registerUser, loginUser, getProfile  } from "../controllers/authController.js";
import{protect, adminOnly } from "../middleware/authMiddleware.js";




const router = express.Router();

// POST: /api/auth/register
router.post("/register", registerUser);


// POST /api/auth/login
router.post("/login", loginUser);

// any Authenticated user
router.get("/profile", protect, getProfile);

// only admins
router.get("/admin-test", protect, adminOnly, (req, res) =>{
    res.json({
        message:"Welcome Admin!"
    });
});

export default router;

