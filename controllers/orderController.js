const asyncHandler = require("../middleware/asyncHandler");

const placeOrder = asyncHandler(async (req, res) => {

    res.status(200).json({
        success: true,
        message: "Place Order API Working",
    });

});

module.exports = {
    placeOrder,
};