const mongoose = require("mongoose");

const stockHistorySchema = new mongoose.Schema(
    {
        product: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Product",
            required: true,
        },

        operation: {
            type: String,
            enum: ["increase", "decrease"],
            required: true,
        },

        quantity: {
            type: Number,
            required: true,
            min: 1,
        },

        previousStock: {
            type: Number,
            required: true,
            min: 0,
        },

        newStock: {
            type: Number,
            required: true,
            min: 0,
        },

        reason: {
            type: String,
            enum: [
                "restock",
                "sale",
                "return",
                "damage",
                "adjustment",
                "other",
            ],
            default: "other",
        },

        updatedBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
            required: true,
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model(
    "StockHistory",
    stockHistorySchema
);