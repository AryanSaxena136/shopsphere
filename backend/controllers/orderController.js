
import mongoose from "mongoose";
import Cart from "../models/Cart.js";
import Product from "../models/Product.js";
import Order from "../models/Order.js";

// PLACE ORDER
export const placeOrder = async (req, res) => {
    const session = await mongoose.startSession();

    try {
        const { shippingAddress, paymentMethod = "COD" } = req.body;

        // Validate payment method
        if (!["COD", "ONLINE"].includes(paymentMethod)) {
            return res.status(400).json({
                message: "Invalid payment method"
            });
        }

        // Validate shipping address
        const requiredFields = [
            "fullName", "address", "city", "postalCode", "phone"
        ];

        if (
            !shippingAddress ||
            requiredFields.some(field =>
                typeof shippingAddress[field] !== "string" ||
                !shippingAddress[field].trim()
            )
        ) {
            return res.status(400).json({
                message: "Please provide a complete shipping address"
            });
        }

        let createdOrder;

        await session.withTransaction(async () => {

            // Find the logged-in user's cart
            const cart = await Cart.findOne({
                user: req.user._id
            }).session(session);

            if (!cart || cart.items.length === 0) {
                const error = new Error("Your cart is empty");
                error.statusCode = 400;
                throw error;
            }

            const orderItems = [];
            let totalAmount = 0;

            // Validate products and calculate total
            for (const item of cart.items) {

                const product = await Product.findById(
                    item.product
                ).session(session);

                if (!product) {
                    const error = new Error("A product in your cart no longer exists");
                    error.statusCode = 400;
                    throw error;
                }

                if (item.quantity > product.stock) {
                    const error = new Error(
                        `Insufficient stock for ${product.name}`
                    );
                    error.statusCode = 400;
                    throw error;
                }

                // Atomically reduce stock only if enough remains
                const updatedProduct = await Product.findOneAndUpdate(
                    {
                        _id: product._id,
                        stock: { $gte: item.quantity }
                    },
                    {
                        $inc: { stock: -item.quantity }
                    },
                    {
                        new: true,
                        session
                    }
                );

                if (!updatedProduct) {
                    const error = new Error(
                        `Stock changed while ordering ${product.name}. Please try again.`
                    );
                    error.statusCode = 409;
                    throw error;
                }

                // Save a snapshot of the product
                orderItems.push({
                    product: product._id,
                    name: product.name,
                    image: product.image,
                    price: product.price,
                    quantity: item.quantity
                });

                totalAmount += product.price * item.quantity;
            }

            // Create order
            const orders = await Order.create(
                [{
                    user: req.user._id,
                    items: orderItems,
                    shippingAddress,
                    totalAmount,
                    paymentMethod,
                    paymentStatus: "PENDING",
                    orderStatus: "PLACED"
                }],
                { session }
            );

            createdOrder = orders[0];

            // Empty the cart
            cart.items = [];
            await cart.save({ session });
        });

        return res.status(201).json({
            message: "Order placed successfully",
            order: createdOrder
        });

    } catch (error) {
        return res.status(error.statusCode || 500).json({
            message: "Failed to place order",
            error: error.message
        });

    } finally {
        await session.endSession();
    }
};

// GET MY ORDERS
export const getMyOrders = async (req, res) => {
    try {
        const orders = await Order.find({
            user: req.user._id
        }).sort({ createdAt: -1 });

        return res.status(200).json({
            message: "Order history fetched successfully",
            count: orders.length,
            orders
        });

    } catch (error) {
        return res.status(500).json({
            message: "Failed to fetch order history",
            error: error.message
        });
    }
};

// GET SINGLE ORDER
export const getOrderById = async (req, res) => {
    try {
        const { orderId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                message: "Invalid order ID"
            });
        }

        const order = await Order.findById(orderId);

        if (!order) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        // Customers can only access their own orders
        if (
            order.user.toString() !== req.user._id.toString() &&
            req.user.role !== "admin"
        ) {
            return res.status(403).json({
                message: "You are not authorized to view this order"
            });
        }

        return res.status(200).json({
            message: "Order fetched successfully",
            order
        });

    } catch (error) {
        return res.status(500).json({
            message: "Failed to fetch order",
            error: error.message
        });
    }
};

// ADMIN: GET ALL ORDERS
export const getAllOrders = async (req, res) => {
    try {
        const orders = await Order.find()
            .populate("user", "name email")
            .sort({ createdAt: -1 });

        return res.status(200).json({
            message: "All orders fetched successfully",
            count: orders.length,
            orders
        });

    } catch (error) {
        return res.status(500).json({
            message: "Failed to fetch orders",
            error: error.message
        });
    }
};

// ADMIN: UPDATE ORDER STATUS
export const updateOrderStatus = async (req, res) => {
    try {
        const { orderId } = req.params;
        const { orderStatus } = req.body;

        if (!mongoose.Types.ObjectId.isValid(orderId)) {
            return res.status(400).json({
                message: "Invalid order ID"
            });
        }

        const allowedStatuses = [
            "PROCESSING",
            "SHIPPED",
            "DELIVERED",
            "CANCELLED"
        ];

        if (!allowedStatuses.includes(orderStatus)) {
            return res.status(400).json({
                message: "Invalid order status"
            });
        }

        const order = await Order.findById(orderId);

        if (!order) {
            return res.status(404).json({
                message: "Order not found"
            });
        }

        if (
            order.orderStatus === "CANCELLED" ||
            order.orderStatus === "DELIVERED"
        ) {
            return res.status(400).json({
                message: "This order can no longer be updated"
            });
        }

        order.orderStatus = orderStatus;

        await order.save();

        return res.status(200).json({
            message: "Order status updated successfully",
            order
        });

    } catch (error) {
        return res.status(500).json({
            message: "Failed to update order status",
            error: error.message
        });
    }
};
