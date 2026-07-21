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
    updateProduct,
    deleteProduct,
    updateStock
} = require("../controllers/productController");

router.get("/",getProducts);
router.get("/:id", getProductById);
router.post(
    "/",
    protect,
    admin,
    addProduct
);
router.patch(
    "/:id/stock",
    protect,
    admin,
    updateStock
);
router.put(
    "/:id",
    protect,
    admin,
    updateProduct
);
router.delete(
    "/:id",
    protect,
    admin,
    deleteProduct
);

module.exports = router;