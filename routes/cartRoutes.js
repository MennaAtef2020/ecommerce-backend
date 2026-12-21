const express = require("express");
const router = express.Router();
const { protect } = require("../middleware/authMiddleware");
const {
  getCart,
  addToCart,
  updateCartItem,
  removeFromCart,
  mergeCart,
} = require("../controllers/cartController");

router.use(protect);

router.get("/", getCart);
router.post("/", addToCart);
router.post("/merge", mergeCart);
router.put("/:productId", updateCartItem);
router.delete("/:productId", removeFromCart);

module.exports = router;
