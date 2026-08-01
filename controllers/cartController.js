const mongoose = require("mongoose");

const Cart = require("../models/Cart");
const Product = require("../models/Product");

const addToCart = async (req, res) => {
    try {
        const { productId, quantity } = req.body;

        // Validate quantity
        const requestedQuantity = Number(quantity);

        if (
            !Number.isInteger(requestedQuantity) ||
            requestedQuantity < 1
        ) {
            return res.status(400).json({
                success: false,
                message: "Quantity must be a positive integer",
            });
        }

        // Validate Product ID
        if (
            !mongoose.Types.ObjectId.isValid(productId)
        ) {
            return res.status(400).json({
                success: false,
                message: "Invalid Product ID",
            });
        }

        // Find active product
        const product = await Product.findOne({
            _id: productId,
            isActive: true,
        });

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found",
            });
        }

        // Check stock
        if (product.stock < requestedQuantity) {
            return res.status(400).json({
                success: false,
                message: `Only ${product.stock} units available`,
            });
        }

        // Find user's cart
        let cart = await Cart.findOne({
            user: req.user._id,
        });

        // Create cart if it doesn't exist
        if (!cart) {
            cart = new Cart({
                user: req.user._id,
                items: [
                    {
                        product: productId,
                        quantity: requestedQuantity,
                    },
                ],
            });
        } else {
            // Check if product already exists
            const existingItem = cart.items.find(
                (item) =>
                    item.product.toString() ===
                    productId
            );

            if (existingItem) {

                const newQuantity =
                    existingItem.quantity +
                    requestedQuantity;

                // Check total quantity against stock
                if (
                    newQuantity > product.stock
                ) {
                    return res.status(400).json({
                        success: false,
                        message: `Only ${product.stock} units available`,
                    });
                }

                existingItem.quantity =
                    newQuantity;

            } else {

                cart.items.push({
                    product: productId,
                    quantity: requestedQuantity,
                });
            }
        }

        await cart.save();

        // Return populated cart
        const populatedCart =
            await Cart.findById(cart._id)
                .populate(
                    "items.product",
                    "name price discount stock images unit isActive"
                )
                .lean();

        res.status(200).json({
            success: true,
            message: "Product added to cart successfully",
            cart: populatedCart,
        });

    } catch (error) {

        console.error(
            "Add To Cart Error:",
            error
        );

        res.status(500).json({
            success: false,
            message: "Failed to add product to cart",
        });
    }
};
const getCart = async (req, res) => {
    try {
        const cart = await Cart.findOne({
            user: req.user._id,
        })
            .populate(
                "items.product",
                "name price discount stock images unit isActive"
            )
            .lean();

        // Cart doesn't exist
        if (!cart) {
            return res.status(200).json({
                success: true,
                cart: {
                    items: [],
                    subtotal: 0,
                    totalDiscount: 0,
                    total: 0,
                    totalItems: 0,
                },
            });
        }

        let subtotal = 0;
        let totalDiscount = 0;
        let totalItems = 0;

        const validItems = [];

        for (const item of cart.items) {

            // Product was deleted or doesn't exist
            if (
                !item.product ||
                !item.product.isActive
            ) {
                continue;
            }

            const product = item.product;

            const quantity = item.quantity;

            const price = product.price;

            const discount = product.discount || 0;

            const discountAmount =
                (price * discount) / 100;

            const finalPrice =
                price - discountAmount;

            subtotal +=
                price * quantity;

            totalDiscount +=
                discountAmount * quantity;

            totalItems += quantity;

            validItems.push({
                product,
                quantity,
                unitPrice: price,
                discountPercentage: discount,
                discountAmount,
                finalPrice,
                itemTotal:
                    finalPrice * quantity,
            });
        }

        const total =
            subtotal - totalDiscount;

        res.status(200).json({
            success: true,

            cart: {
                _id: cart._id,
                user: cart.user,

                items: validItems,

                totalItems,

                subtotal,

                totalDiscount,

                total,
            },
        });

    } catch (error) {

        console.error(
            "Get Cart Error:",
            error
        );

        res.status(500).json({
            success: false,
            message: "Failed to fetch cart",
        });
    }
};

const updateCartItem = async (req, res) => {
    try {
        const { productId } = req.params;
        const { quantity } = req.body;

        // Validate Product ID
        if (!mongoose.Types.ObjectId.isValid(productId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid Product ID",
            });
        }

        // Validate quantity
        const requestedQuantity = Number(quantity);

        if (
            !Number.isInteger(requestedQuantity) ||
            requestedQuantity < 1
        ) {
            return res.status(400).json({
                success: false,
                message: "Quantity must be a positive integer",
            });
        }

        // Find active product
        const product = await Product.findOne({
            _id: productId,
            isActive: true,
        });

        if (!product) {
            return res.status(404).json({
                success: false,
                message: "Product not found",
            });
        }

        // Check stock
        if (requestedQuantity > product.stock) {
            return res.status(400).json({
                success: false,
                message: `Only ${product.stock} units available`,
            });
        }

        // Find user's cart
        const cart = await Cart.findOne({
            user: req.user._id,
        });

        if (!cart) {
            return res.status(404).json({
                success: false,
                message: "Cart not found",
            });
        }

        // Find cart item
        const cartItem = cart.items.find(
            (item) =>
                item.product.toString() === productId
        );

        if (!cartItem) {
            return res.status(404).json({
                success: false,
                message: "Product not found in cart",
            });
        }

        // Update quantity
        cartItem.quantity = requestedQuantity;

        await cart.save();

        // Return updated cart
        const updatedCart =
            await Cart.findById(cart._id)
                .populate(
                    "items.product",
                    "name price discount stock images unit isActive"
                )
                .lean();

        res.status(200).json({
            success: true,
            message: "Cart item quantity updated successfully",
            cart: updatedCart,
        });

    } catch (error) {

        console.error(
            "Update Cart Item Error:",
            error
        );

        res.status(500).json({
            success: false,
            message: "Failed to update cart item",
        });
    }
};
const removeCartItem = async (req, res) => {
    try {
        const { productId } = req.params;

        // Validate Product ID
        if (!mongoose.Types.ObjectId.isValid(productId)) {
            return res.status(400).json({
                success: false,
                message: "Invalid Product ID",
            });
        }

        // Find user's cart
        const cart = await Cart.findOne({
            user: req.user._id,
        });

        if (!cart) {
            return res.status(404).json({
                success: false,
                message: "Cart not found",
            });
        }

        // Find item
        const itemIndex = cart.items.findIndex(
            (item) =>
                item.product.toString() === productId
        );

        // Product not in cart
        if (itemIndex === -1) {
            return res.status(404).json({
                success: false,
                message: "Product not found in cart",
            });
        }

        // Remove item
        cart.items.splice(itemIndex, 1);

        await cart.save();

        // Return updated cart
        const updatedCart =
            await Cart.findById(cart._id)
                .populate(
                    "items.product",
                    "name price discount stock images unit isActive"
                )
                .lean();

        res.status(200).json({
            success: true,
            message: "Product removed from cart successfully",
            cart: updatedCart,
        });

    } catch (error) {

        console.error(
            "Remove Cart Item Error:",
            error
        );

        res.status(500).json({
            success: false,
            message: "Failed to remove product from cart",
        });
    }
};
const clearCart = async (req, res) => {
    try {

        const cart = await Cart.findOne({
            user: req.user._id
        });

        if (!cart) {
            return res.status(404).json({
                success: false,
                message: "Cart not found"
            });
        }

        cart.items = [];

        await cart.save();

        res.status(200).json({
            success: true,
            message: "Cart cleared successfully",
            cart
        });

    } catch (error) {

        console.error(error);

        res.status(500).json({
            success: false,
            message: "Failed to clear cart"
        });

    }
};
module.exports = {
    addToCart,
    getCart,
    updateCartItem,
    removeCartItem,
    clearCart
};