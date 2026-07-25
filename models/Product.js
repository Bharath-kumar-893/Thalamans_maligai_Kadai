const mongoose = require("mongoose");

const productSchema = new mongoose.Schema(
    {
        name: {
            type: String,
            required: true,
            trim: true,
        },

        description: {
            type: String,
            required: true,
        },

        category: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "Category",
            required: true,
        },

        brand: {
            type: String,
            default: "Generic",
        },

        price: {
            type: Number,
            required: true,
            min: 0,
        },

      discount: {
    type: Number,
    default: 0,
    min: 0,
    max: 100,
},

        stock: {
            type: Number,
            required: true,
            default: 0,
        },

        sku: {
            type: String,
            unique: true,
            required: true,
        },

        barcode: {
            type: String,
            default: "",
        },

        unit: {
            type: String,
            enum: [
                "kg",
                "g",
                "litre",
                "ml",
                "packet",
                "piece",
                "box"
            ],
            default: "piece",
        },

        images: [
            {
                type: String,
            },
        ],

        isActive: {
            type: Boolean,
            default: true,
        },

        createdBy: {
            type: mongoose.Schema.Types.ObjectId,
            ref: "User",
        },
    },
    {
        timestamps: true,
    }
);

module.exports = mongoose.model("Product", productSchema);