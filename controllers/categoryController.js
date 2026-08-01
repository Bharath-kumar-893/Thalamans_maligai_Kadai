const mongoose = require("mongoose");
const Category = require("../models/Category");
const asyncHandler = require("../middleware/asyncHandler");
const ApiError = require("../utils/ApiError");

// Create Category
const createCategory = asyncHandler(async (req, res) => {
    const { name, description = "" } = req.body;

    if (!name || !name.trim()) {
        throw new ApiError(400, "Category name is required");
    }

    const existingCategory = await Category.findOne({
        name: name.trim(),
        isActive: true,
    });

    if (existingCategory) {
        throw new ApiError(409, "Category already exists");
    }

    const category = await Category.create({
        name: name.trim(),
        description: description.trim(),
        createdBy: req.user._id,
    });

    res.status(201).json({
        success: true,
        message: "Category created successfully",
        category,
    });
});

// Get Categories
const getCategories = asyncHandler(async (req, res) => {
    let {
        page = 1,
        limit = 10,
        search = "",
        sort = "createdAt",
        order = "desc",
    } = req.query;

    page = Math.max(1, parseInt(page) || 1);
    limit = Math.max(1, Math.min(100, parseInt(limit) || 10));

    const allowedSortFields = ["name", "createdAt", "updatedAt"];

    if (!allowedSortFields.includes(sort)) {
        throw new ApiError(400, "Invalid sort field");
    }

    const query = {
        isActive: true,
    };

    if (search.trim()) {
        query.name = {
            $regex: search.trim(),
            $options: "i",
        };
    }

    const sortOption = {
        [sort]: order === "asc" ? 1 : -1,
    };

    const skip = (page - 1) * limit;

    const categories = await Category.find(query)
        .populate("createdBy", "name email")
        .sort(sortOption)
        .skip(skip)
        .limit(limit)
        .lean();

    const totalCategories = await Category.countDocuments(query);

    const totalPages = Math.ceil(totalCategories / limit);

    res.status(200).json({
        success: true,
        currentPage: page,
        categoriesPerPage: limit,
        totalPages,
        totalCategories,
        hasNextPage: page < totalPages,
        hasPreviousPage: page > 1,
        categories,
    });
});

// Get Category By ID
const getCategoryById = asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new ApiError(400, "Invalid Category ID");
    }

    const category = await Category.findOne({
        _id: id,
        isActive: true,
    })
        .populate("createdBy", "name email")
        .lean();

    if (!category) {
        throw new ApiError(404, "Category not found");
    }

    res.status(200).json({
        success: true,
        category,
    });
});

// Update Category
const updateCategory = asyncHandler(async (req, res) => {
    const { id } = req.params;
    const { name, description } = req.body;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new ApiError(400, "Invalid Category ID");
    }

    if (!name || !name.trim()) {
        throw new ApiError(400, "Category name is required");
    }

    const category = await Category.findOne({
        _id: id,
        isActive: true,
    });

    if (!category) {
        throw new ApiError(404, "Category not found");
    }

    const duplicateCategory = await Category.findOne({
        _id: { $ne: id },
        name: name.trim(),
        isActive: true,
    });

    if (duplicateCategory) {
        throw new ApiError(
            409,
            "Another category with this name already exists"
        );
    }

    category.name = name.trim();

    if (description !== undefined) {
        category.description = description.trim();
    }

    await category.save();

    res.status(200).json({
        success: true,
        message: "Category updated successfully",
        category,
    });
});

// Delete Category
const deleteCategory = asyncHandler(async (req, res) => {
    const { id } = req.params;

    if (!mongoose.Types.ObjectId.isValid(id)) {
        throw new ApiError(400, "Invalid Category ID");
    }

    const category = await Category.findOne({
        _id: id,
        isActive: true,
    });

    if (!category) {
        throw new ApiError(404, "Category not found");
    }

    category.isActive = false;

    await category.save();

    res.status(200).json({
        success: true,
        message: "Category deleted successfully",
    });
});

module.exports = {
    createCategory,
    getCategories,
    getCategoryById,
    updateCategory,
    deleteCategory,
};