const express = require("express");
const router = express.Router();
const { protect, authorize } = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");
const {
  createProduct,
  updateProduct,
  deleteProduct,
  getProducts,
  getProductById,
  getSellerProducts,
  addReview,
  replyToReview,
  getFeaturedProducts,
} = require("../controllers/productController");

// Public routes
router.get("/", getProducts);
router.get("/homepage/featured", getFeaturedProducts);

// Seller-only routes (must come before "/:id" to avoid route clash)
router.get("/seller/my-products", protect, authorize("seller", "admin"), getSellerProducts);

router.get("/:id", getProductById);

router.post("/", protect, authorize("seller", "admin"), upload.array("images", 6), createProduct);
router.put("/:id", protect, authorize("seller", "admin"), upload.array("images", 6), updateProduct);
router.delete("/:id", protect, authorize("seller", "admin"), deleteProduct);

// Reviews
router.post("/:id/reviews", protect, addReview);
router.post("/:id/reviews/:reviewId/reply", protect, authorize("seller", "admin"), replyToReview);

module.exports = router;
