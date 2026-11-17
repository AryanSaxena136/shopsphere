
import Cart from "../models/Cart.js";
import Product from "../models/Product.js";

// ADD PRODUCT TO CART
export const addToCart = async (req, res) => {
    try {
        const { productId, quantity = 1 } = req.body;

        // Validate quantity
        const qty = Number(quantity);

        if (!Number.isInteger(qty) || qty < 1) {
            return res.status(400).json({
                message: "Quantity must be a positive integer"
            });
        }

        // Check whether product exists
        const product = await Product.findById(productId);

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        // Check available stock
        if (qty > product.stock) {
            return res.status(400).json({
                message: "Insufficient stock"
            });
        }

        // Find user's existing cart
        let cart = await Cart.findOne({
            user: req.user._id
        });

        // Create cart if it doesn't exist
        if (!cart) {
            cart = new Cart({
                user: req.user._id,
                items: []
            });
        }

        // Check whether product is already in cart
        const existingItem = cart.items.find(
            item => item.product.toString() === productId
        );

        if (existingItem) {
            const newQuantity = existingItem.quantity + qty;

            if (newQuantity > product.stock) {
                return res.status(400).json({
                    message: "Requested quantity exceeds available stock"
                });
            }

            existingItem.quantity = existingItem.stock;
        } else {
            cart.items.push({
                product: product._id,
                quantity: qty
            });
        }

        await cart.save();

        await cart.populate("items.product");

        return res.status(200).json({
            message: "Product added to cart successfully",
            cart
        });

    } catch (error) {
        return res.status(500).json({
            message: "Failed to add product to cart",
            error: error.message
        });
    }
};



// GET USER CART
export const getCart = async (req, res) => {
    try {
        const cart = await Cart.findOne({
            user: req.user._id
        }).populate("items.product");

        // If user has no cart
        if (!cart) {
            return res.status(200).json({
                message: "Your cart is empty",
                items: [],
                totalAmount: 0
            });
        }

        // Calculate total amount
        const totalAmount = cart.items.reduce((total, item) => {
            return total + (item.product.price * item.quantity);
        }, 0);

        return res.status(200).json({
            message: "Cart fetched successfully",
            cart,
            totalAmount
        });

    } catch (error) {
        return res.status(500).json({
            message: "Failed to fetch cart",
            error: error.message
        });
    }
};



import mongoose from "mongoose";

// UPDATE CART ITEM QUANTITY
export const updateCartItem = async (req, res) => {
    try {
        const { productId } = req.params;
        const { quantity } = req.body;

        // Validate product ID
        if (!mongoose.Types.ObjectId.isValid(productId)) {
            return res.status(400).json({
                message: "Invalid product ID"
            });
        }

        // Validate quantity
        const qty = Number(quantity);

        if (!Number.isInteger(qty) || qty < 1) {
            return res.status(400).json({
                message: "Quantity must be a positive integer"
            });
        }

        // Find user's cart
        const cart = await Cart.findOne({
            user: req.user._id
        });

        if (!cart) {
            return res.status(404).json({
                message: "Cart not found"
            });
        }

        // Find item inside cart
        const cartItem = cart.items.find(
            item => item.product.toString() === productId
        );

        if (!cartItem) {
            return res.status(404).json({
                message: "Product not found in cart"
            });
        }

        // Check product stock
        const product = await Product.findById(productId);

        if (!product) {
            return res.status(404).json({
                message: "Product not found"
            });
        }

        if (qty > product.stock) {
            return res.status(400).json({
                message: "Requested quantity exceeds available stock"
            });
        }

        // Update quantity
        cartItem.quantity = qty;

        await cart.save();
        await cart.populate("items.product");

        return res.status(200).json({
            message: "Cart quantity updated successfully",
            cart
        });

    } catch (error) {
        return res.status(500).json({
            message: "Failed to update cart",
            error: error.message
        });
    }
};

export const removeFromCart = async (req, res) => {
    try {
        const { productId } = req.params;

        if (!mongoose.Types.ObjectId.isValid(productId)) {
            return res.status(400).json({
                message: "Invalid product ID"
            });
        }

        const cart = await Cart.findOne({
            user: req.user._id
        });

        if (!cart) {
            return res.status(404).json({
                message: "Cart not found"
            });
        }

        const itemExists = cart.items.some(
            item => item.product.toString() === productId
        );

        if (!itemExists) {
            return res.status(404).json({
                message: "Product not found in cart"
            });
        }

        // Remove the matching item
        cart.items = cart.items.filter(
            item => item.product.toString() !== productId
        );

        await cart.save();

        await cart.populate("items.product");

        return res.status(200).json({
            message: "Product removed from cart successfully",
            cart
        });

    } catch (error) {
        return res.status(500).json({
            message: "Failed to remove product from cart",
            error: error.message
        });
    }
};

export const clearCart = async (req, res) => {
    try {
        const cart = await Cart.findOne({
            user: req.user._id
        });

        if (!cart) {
            return res.status(404).json({
                message: "Cart not found"
            });
        }

        // Empty the items array
        cart.items = [];

        await cart.save();

        return res.status(200).json({
            message: "Cart cleared successfully",
            cart
        });

    } catch (error) {
        return res.status(500).json({
            message: "Failed to clear cart",
            error: error.message
        });
    }
};
