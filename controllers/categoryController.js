const mongoose = require("mongoose");
const Category = require("../models/Category");

const createCategory = async (req, res) => {
    try {

        const { name, description = "" } = req.body;

        // Validate name
        if (!name || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Category name is required",
            });
        }

        // Check duplicate category
        const existingCategory = await Category.findOne({
            name: name.trim(),
        });

        if (existingCategory) {
            return res.status(409).json({
                success: false,
                message: "Category already exists",
            });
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

    } catch (error) {

        console.error("Create Category Error:", error);

        res.status(500).json({
            success: false,
            message: "Failed to create category",
        });
    }
};
const getCategories = async (req, res) => {
    try {
        let {
            page = 1,
            limit = 10,
            search = "",
            sort = "createdAt",
            order = "desc",
        } = req.query;

        // Pagination validation
        page = Math.max(1, parseInt(page) || 1);

        limit = Math.max(
            1,
            Math.min(100, parseInt(limit) || 10)
        );

        // Allowed sorting fields
        const allowedSortFields = [
            "name",
            "createdAt",
            "updatedAt",
        ];

        if (!allowedSortFields.includes(sort)) {
            return res.status(400).json({
                success: false,
                message: "Invalid sort field",
            });
        }

        // Build query
        const query = {
            isActive: true,
        };

        // Search category name
        if (search.trim()) {
            query.name = {
                $regex: search.trim(),
                $options: "i",
            };
        }

        // Sorting
        const sortOption = {
            [sort]: order === "asc" ? 1 : -1,
        };

        // Pagination
        const skip = (page - 1) * limit;

        // Fetch categories
        const categories = await Category.find(query)
            .populate("createdBy", "name email")
            .sort(sortOption)
            .skip(skip)
            .limit(limit)
            .lean();

        // Count total
        const totalCategories =
            await Category.countDocuments(query);

        const totalPages = Math.ceil(
            totalCategories / limit
        );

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

    } catch (error) {

        console.error(
            "Get Categories Error:",
            error
        );

        res.status(500).json({
            success: false,
            message: "Failed to fetch categories",
        });
    }
};
const getCategoryById = async (req, res) => {
    try {
        const { id } = req.params;

        // Validate ObjectId
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid Category ID",
            });
        }

        // Find active category
        const category = await Category.findOne({
            _id: id,
            isActive: true,
        })
            .populate("createdBy", "name email")
            .lean();

        // Category not found
        if (!category) {
            return res.status(404).json({
                success: false,
                message: "Category not found",
            });
        }

        res.status(200).json({
            success: true,
            category,
        });

    } catch (error) {

        console.error(
            "Get Category By ID Error:",
            error
        );

        res.status(500).json({
            success: false,
            message: "Failed to fetch category",
        });
    }
};
const updateCategory = async (req, res) => {
    try {
        const { id } = req.params;
        const { name, description } = req.body;

        // Validate Category ID
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid Category ID",
            });
        }

        // Validate name
        if (!name || !name.trim()) {
            return res.status(400).json({
                success: false,
                message: "Category name is required",
            });
        }

        // Find active category
        const category = await Category.findOne({
            _id: id,
            isActive: true,
        });

        if (!category) {
            return res.status(404).json({
                success: false,
                message: "Category not found",
            });
        }

        // Check duplicate name
        const duplicateCategory = await Category.findOne({
            _id: { $ne: id },
            name: name.trim(),
            isActive: true,
        });

        if (duplicateCategory) {
            return res.status(409).json({
                success: false,
                message: "Another category with this name already exists",
            });
        }

        // Update fields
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

    } catch (error) {

        console.error(
            "Update Category Error:",
            error
        );

        res.status(500).json({
            success: false,
            message: "Failed to update category",
        });
    }
};
const deleteCategory = async (req, res) => {
    try {
        const { id } = req.params;

        // Validate Category ID
        if (!mongoose.Types.ObjectId.isValid(id)) {
            return res.status(400).json({
                success: false,
                message: "Invalid Category ID",
            });
        }

        // Find active category
        const category = await Category.findOne({
            _id: id,
            isActive: true,
        });

        if (!category) {
            return res.status(404).json({
                success: false,
                message: "Category not found",
            });
        }

        // Soft delete
        category.isActive = false;

        await category.save();

        res.status(200).json({
            success: true,
            message: "Category deleted successfully",
        });

    } catch (error) {

        console.error(
            "Delete Category Error:",
            error
        );

        res.status(500).json({
            success: false,
            message: "Failed to delete category",
        });
    }
};
module.exports = {
    createCategory,
    getCategories,
    getCategoryById,
    updateCategory,
    deleteCategory
};