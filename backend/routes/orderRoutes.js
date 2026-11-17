
import express from "express";

import {
    placeOrder,
    getMyOrders,
    getOrderById,
    getAllOrders,
    updateOrderStatus
} from "../controllers/orderController.js";

import {
    protect,
    adminOnly
} from "../middleware/authMiddleware.js";

const router = express.Router();

// Customer routes
router.post("/place", protect, placeOrder);
router.get("/my-orders", protect, getMyOrders);
router.get("/:orderId", protect, getOrderById);

// Admin routes
router.get("/", protect, adminOnly, getAllOrders);

router.put(
    "/:orderId/status",
    protect,
    adminOnly,
    updateOrderStatus
);

export default router;
