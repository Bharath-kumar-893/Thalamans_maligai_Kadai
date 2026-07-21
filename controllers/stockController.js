const mongoose = require("mongoose");
const StockHistory = require("../models/StockHistory");

const getStockHistory = async (req, res) => {
    try {
        let {
            page = 1,
            limit = 10,
            productId,
            operation,
            reason,
        } = req.query;

        page = Math.max(1, parseInt(page) || 1);

        limit = Math.max(
            1,
            Math.min(100, parseInt(limit) || 10)
        );

        const query = {};

        // Filter by product
        if (productId) {
            if (!mongoose.Types.ObjectId.isValid(productId)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid Product ID",
                });
            }

            query.product = productId;
        }

        // Filter by operation
        if (operation) {
            if (!["increase", "decrease"].includes(operation)) {
                return res.status(400).json({
                    success: false,
                    message: "Invalid operation",
                });
            }

            query.operation = operation;
        }

        // Filter by reason
        if (reason) {
            query.reason = reason;
        }

        const skip = (page - 1) * limit;

        const history = await StockHistory.find(query)
            .populate("product", "name sku stock")
            .populate("updatedBy", "name email")
            .sort({ createdAt: -1 })
            .skip(skip)
            .limit(limit)
            .lean();

        const totalRecords =
            await StockHistory.countDocuments(query);

        const totalPages = Math.ceil(
            totalRecords / limit
        );

        res.status(200).json({
            success: true,
            currentPage: page,
            productsPerPage: limit,
            totalPages,
            totalRecords,
            hasNextPage: page < totalPages,
            hasPreviousPage: page > 1,
            history,
        });
    } catch (error) {
        console.error(
            "Get Stock History Error:",
            error
        );

        res.status(500).json({
            success: false,
            message: "Failed to fetch stock history",
        });
    }
};

module.exports = {
    getStockHistory,
};