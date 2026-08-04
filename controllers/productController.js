const mongoose = require("mongoose");
const Product = require("../models/Product");
const Category = require("../models/Category");
const StockHistory = require("../models/StockHistory");
const asyncHandler = require("../middleware/asyncHandler");
const ApiError = require("../utils/ApiError");

//Add product 
const addProduct = asyncHandler(async (req, res) => {

    const {
        name,
        description,
        category,
        brand,
        price,
        discount,
        stock,
        sku,
        barcode,
        unit,
        images
    } = req.body;

    if (!mongoose.Types.ObjectId.isValid(category)) {
        throw new ApiError(400, "Invalid Category ID");
    }

    const existingCategory = await Category.findOne({
        _id: category,
        isActive: true
    });

    if (!existingCategory) {
        throw new ApiError(
            400,
            "Category not found or inactive"
        );
    }

    try {

        const product = await Product.create({
            name,
            description,
            category,
            brand,
            price,
            discount,
            stock,
            sku,
            barcode,
            unit,
            images,
            createdBy: req.user._id
        });

        res.status(201).json({
            success: true,
            message: "Product Added Successfully",
            product
        });

    } catch (error) {

        if (error.code === 11000) {
            throw new ApiError(
                409,
                "SKU already exists"
            );
        }

        throw error;
    }

});
// Function to get the product by id
const getProducts = asyncHandler(async (req, res) => {

    let {
        page = 1,
        limit = 10,
        search = "",
        category,
        sort = "createdAt",
        order = "desc",
    } = req.query;

    // Pagination
    page = Math.max(1, parseInt(page) || 1);
    limit = Math.max(1, Math.min(100, parseInt(limit) || 10));

    // Allowed Sort Fields
    const allowedSortFields = [
        "name",
        "price",
        "stock",
        "createdAt",
        "updatedAt",
    ];

    if (!allowedSortFields.includes(sort)) {
        throw new ApiError(400, "Invalid sort field");
    }

    // Build Query
    const query = {
        isActive: true,
    };

    // Search
    if (search.trim()) {
        query.name = {
            $regex: search.trim(),
            $options: "i",
        };
    }

    // Category Filter
    if (category) {

        if (!mongoose.Types.ObjectId.isValid(category)) {
            throw new ApiError(400, "Invalid Category ID");
        }

        query.category = category;
    }

    // Sorting
    const sortOption = {
        [sort]: order === "asc" ? 1 : -1,
    };

    // Pagination
    const skip = (page - 1) * limit;

    // Fetch Products
    const products = await Product.find(query)
        .populate("category", "name")
        .populate("createdBy", "name email")
        .sort(sortOption)
        .skip(skip)
        .limit(limit)
        .lean();

    // Count
    const totalProducts = await Product.countDocuments(query);

    const totalPages = Math.ceil(totalProducts / limit);

    res.status(200).json({
        success: true,
        currentPage: page,
        productsPerPage: limit,
        totalPages,
        totalProducts,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
        products,
    });

});
// get product by ID
const getProductById = asyncHandler(async (req, res) => {

    const { id } = req.params;

    // Validate Product ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new ApiError(400, "Invalid Product ID");
    }

    // Find Active Product
    const product = await Product.findOne({
        _id: id,
        isActive: true,
    })
        .populate("category", "name")
        .populate("createdBy", "name email")
        .lean();

    if (!product) {
        throw new ApiError(404, "Product not found");
    }

    res.status(200).json({
        success: true,
        product,
    });

});
//update the product 
const updateProduct = asyncHandler(async (req, res) => {

    const { id } = req.params;

    // Validate Product ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new ApiError(400, "Invalid Product ID");
    }

    const product = await Product.findOne({
        _id: id,
        isActive: true,
    });

    if (!product) {
        throw new ApiError(404, "Product not found");
    }

    const {
        name,
        description,
        category,
        brand,
        price,
        discount,
        stock,
        sku,
        barcode,
        unit,
        images,
    } = req.body;

    // Validate Category
    if (category) {

        if (!mongoose.Types.ObjectId.isValid(category)) {
            throw new ApiError(400, "Invalid Category ID");
        }

        const existingCategory = await Category.findOne({
            _id: category,
            isActive: true,
        });

        if (!existingCategory) {
            throw new ApiError(404, "Category not found");
        }

        product.category = category;
    }

    // Check Duplicate SKU
    if (sku) {

        const duplicateSKU = await Product.findOne({
            sku,
            _id: { $ne: id },
        });

        if (duplicateSKU) {
            throw new ApiError(409, "SKU already exists");
        }

        product.sku = sku;
    }

    // Update Fields
    if (name !== undefined) product.name = name;
    if (description !== undefined) product.description = description;
    if (brand !== undefined) product.brand = brand;
    if (price !== undefined) product.price = price;
    if (discount !== undefined) product.discount = discount;
    if (stock !== undefined) product.stock = stock;
    if (barcode !== undefined) product.barcode = barcode;
    if (unit !== undefined) product.unit = unit;
    if (images !== undefined) product.images = images;

    await product.save();

    res.status(200).json({
        success: true,
        message: "Product updated successfully",
        product,
    });

});

// delete product 
const deleteProduct = asyncHandler(async (req, res) => {

    const { id } = req.params;

    // Validate Product ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new ApiError(400, "Invalid Product ID");
    }

    // Find Active Product
    const product = await Product.findOne({
        _id: id,
        isActive: true,
    });

    if (!product) {
        throw new ApiError(404, "Product not found");
    }

    // Soft Delete
    product.isActive = false;

    await product.save();

    res.status(200).json({
        success: true,
        message: "Product deleted successfully",
    });

});

// update stock 
const updateStock = asyncHandler(async (req, res) => {

    const { id } = req.params;
    const { operation, quantity } = req.body;

    // Validate Product ID
    if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new ApiError(400, "Invalid Product ID");
    }

    // Validate Operation
    if (!["increase", "decrease"].includes(operation)) {
        throw new ApiError(
            400,
            "Operation must be either increase or decrease"
        );
    }

    // Validate Quantity
    if (!quantity || quantity <= 0) {
        throw new ApiError(
            400,
            "Quantity must be greater than zero"
        );
    }

    // Find Product
    const product = await Product.findOne({
        _id: id,
        isActive: true,
    });

    if (!product) {
        throw new ApiError(404, "Product not found");
    }

    const previousStock = product.stock;

    // Increase Stock
    if (operation === "increase") {
        product.stock += quantity;
    }

    // Decrease Stock
    else {

        if (product.stock < quantity) {
            throw new ApiError(
                400,
                "Insufficient stock"
            );
        }

        product.stock -= quantity;
    }

    await product.save();

    // Save History
    await StockHistory.create({
        product: product._id,
        previousStock,
        newStock: product.stock,
        quantity,
        operation,
        updatedBy: req.user._id,
    });

    res.status(200).json({
        success: true,
        message: "Stock updated successfully",
        product,
    });

});
module.exports = {
    addProduct,
    getProducts,
    getProductById,
    updateProduct,
    deleteProduct,
    updateStock
};