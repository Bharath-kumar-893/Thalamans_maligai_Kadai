const express = require("express");

const router = express.Router();

const {
    protect,
} = require("../middleware/authMiddleware");

const {
    admin,
} = require("../middleware/adminMiddleware");

const {
    getStockHistory,
} = require("../controllers/stockController");

router.get(
    "/history",
    protect,
    admin,
    getStockHistory
);

module.exports = router;