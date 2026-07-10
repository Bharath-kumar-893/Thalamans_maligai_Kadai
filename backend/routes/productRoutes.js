const express = require("express");

const router = express.Router();

const {
    protect
} = require("../middleware/authMiddleware");

const {
    admin
} = require("../middleware/adminMiddleware");

const {
    addProduct,
    getProducts,
    getProductById,
    updateProduct
} = require("../controllers/productController");

router.get("/",getProducts);
router.get("/:id", getProductById);
router.post(
    "/",
    protect,
    admin,
    addProduct
);
router.put(
    "/:id",
    protect,
    admin,
    updateProduct
);

module.exports = router;