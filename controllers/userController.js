const User = require("../models/User");
const Order = require("../models/Order");

// @desc    Get logged in user's profile
// @route   GET /api/users/me
exports.getProfile = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate("wishlist");
    res.status(200).json(user);
  } catch (error) {
    next(error);
  }
};

// @desc    Update profile (cannot change email)
// @route   PUT /api/users/me
exports.updateProfile = async (req, res, next) => {
  try {
    const { firstName, lastName, mobilePhone, birthdate, address, city, country } = req.body;

    const user = await User.findById(req.user._id);

    if (firstName) user.firstName = firstName;
    if (lastName) user.lastName = lastName;
    if (mobilePhone) user.mobilePhone = mobilePhone;
    if (birthdate) user.birthdate = birthdate;
    if (req.file) user.profilePicture = `/uploads/${req.file.filename}`;

    user.address = {
      address: address ?? user.address?.address,
      city: city ?? user.address?.city,
      country: country ?? user.address?.country,
    };

    await user.save();
    res.status(200).json({ message: "Profile updated successfully", user });
  } catch (error) {
    next(error);
  }
};

// @desc    Get logged in user's orders
// @route   GET /api/users/me/orders
exports.getMyOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ user: req.user._id }).sort({ createdAt: -1 });
    res.status(200).json(orders);
  } catch (error) {
    next(error);
  }
};

// @desc    Get wishlist
// @route   GET /api/users/me/wishlist
exports.getWishlist = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id).populate("wishlist");
    res.status(200).json(user.wishlist);
  } catch (error) {
    next(error);
  }
};

// @desc    Add product to wishlist
// @route   POST /api/users/me/wishlist/:productId
exports.addToWishlist = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    if (!user.wishlist.includes(req.params.productId)) {
      user.wishlist.push(req.params.productId);
      await user.save();
    }
    res.status(200).json({ message: "Added to wishlist" });
  } catch (error) {
    next(error);
  }
};

// @desc    Remove product from wishlist
// @route   DELETE /api/users/me/wishlist/:productId
exports.removeFromWishlist = async (req, res, next) => {
  try {
    const user = await User.findById(req.user._id);
    user.wishlist = user.wishlist.filter((id) => id.toString() !== req.params.productId);
    await user.save();
    res.status(200).json({ message: "Removed from wishlist" });
  } catch (error) {
    next(error);
  }
};
