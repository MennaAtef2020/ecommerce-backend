const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/authMiddleware");
const {
  getAllUsers,
  updateUser,
  deleteUser,
  getPendingProducts,
  reviewProduct,
  toggleFeatureProduct,
  getAllOrders,
  getAnalytics,
} = require("../controllers/adminController");

router.use(protect, authorize("admin")); // every route below is admin-only

router.get("/users", getAllUsers);
router.put("/users/:id", updateUser);
router.delete("/users/:id", deleteUser);

router.get("/products/pending", getPendingProducts);
router.put("/products/:id/review", reviewProduct);
router.put("/products/:id/feature", toggleFeatureProduct);

router.get("/orders", getAllOrders);
router.get("/analytics", getAnalytics);

module.exports = router;
