const express = require("express");
const router = express.Router();
const upload = require("../middleware/uploadMiddleware");
const {
  register,
  activateAccount,
  login,
  forgotPassword,
  resetPassword,
} = require("../controllers/authController");

router.post("/register", upload.single("profilePicture"), register);
router.get("/activate/:token", activateAccount);
router.post("/login", login);
router.post("/forgot-password", forgotPassword);
router.post("/reset-password/:token", resetPassword);

module.exports = router;
