const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const upload = require("../middleware/uploadMiddleware");
const {
  getProfile,
  updateProfile,
  getMyOrders,
  getWishlist,
  addToWishlist,
  removeFromWishlist,
} = require("../controllers/userController");

router.use(protect); // all routes below require login

router.get("/me", getProfile);
router.put("/me", upload.single("profilePicture"), updateProfile);
router.get("/me/orders", getMyOrders);
router.get("/me/wishlist", getWishlist);
router.post("/me/wishlist/:productId", addToWishlist);
router.delete("/me/wishlist/:productId", removeFromWishlist);

module.exports = router;
