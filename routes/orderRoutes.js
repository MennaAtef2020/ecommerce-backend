const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/authMiddleware");
const {
  createOrder,
  getOrderById,
  getSellerOrders,
  updateOrderStatus,
} = require("../controllers/orderController");

router.use(protect);

router.post("/", createOrder);
router.get("/seller/my-sales", authorize("seller", "admin"), getSellerOrders);
router.get("/:id", getOrderById);
router.put("/:id/status", authorize("seller", "admin"), updateOrderStatus);

module.exports = router;
