const User = require("../models/User");
const Product = require("../models/Product");
const Order = require("../models/Order");

// @desc    Get all users
// @route   GET /api/admin/users
exports.getAllUsers = async (req, res, next) => {
  try {
    const users = await User.find().select("-password");
    res.status(200).json(users);
  } catch (error) {
    next(error);
  }
};

// @desc    Update a user's role or block/unblock (activate/deactivate)
// @route   PUT /api/admin/users/:id
exports.updateUser = async (req, res, next) => {
  try {
    const { role, isActive } = req.body;
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });

    if (role) user.role = role;
    if (isActive !== undefined) user.isActive = isActive;

    await user.save();
    res.status(200).json({ message: "User updated", user });
  } catch (error) {
    next(error);
  }
};

// @desc    Delete a user
// @route   DELETE /api/admin/users/:id
exports.deleteUser = async (req, res, next) => {
  try {
    const user = await User.findById(req.params.id);
    if (!user) return res.status(404).json({ message: "User not found" });
    await user.deleteOne();
    res.status(200).json({ message: "User deleted" });
  } catch (error) {
    next(error);
  }
};

// @desc    Get pending products awaiting approval
// @route   GET /api/admin/products/pending
exports.getPendingProducts = async (req, res, next) => {
  try {
    const products = await Product.find({ status: "pending" }).populate("seller", "firstName lastName email");
    res.status(200).json(products);
  } catch (error) {
    next(error);
  }
};

// @desc    Approve or reject a product
// @route   PUT /api/admin/products/:id/review
// body: { status: "approved" | "rejected" }
exports.reviewProduct = async (req, res, next) => {
  try {
    const { status } = req.body;
    if (!["approved", "rejected"].includes(status)) {
      return res.status(400).json({ message: "Status must be 'approved' or 'rejected'" });
    }

    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });

    product.status = status;
    await product.save();

    res.status(200).json({ message: `Product ${status}`, product });
  } catch (error) {
    next(error);
  }
};

// @desc    Feature/unfeature a product on homepage
// @route   PUT /api/admin/products/:id/feature
exports.toggleFeatureProduct = async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) return res.status(404).json({ message: "Product not found" });

    product.isFeatured = !product.isFeatured;
    await product.save();

    res.status(200).json({ message: `Product isFeatured set to ${product.isFeatured}`, product });
  } catch (error) {
    next(error);
  }
};

// @desc    Get all orders (admin)
// @route   GET /api/admin/orders
exports.getAllOrders = async (req, res, next) => {
  try {
    const orders = await Order.find().populate("user", "firstName lastName email").sort({ createdAt: -1 });
    res.status(200).json(orders);
  } catch (error) {
    next(error);
  }
};

// @desc    Basic sales analytics
// @route   GET /api/admin/analytics
exports.getAnalytics = async (req, res, next) => {
  try {
    const totalOrders = await Order.countDocuments();
    const totalUsers = await User.countDocuments();
    const totalProducts = await Product.countDocuments({ status: "approved" });

    const revenueAgg = await Order.aggregate([
      { $match: { status: { $ne: "Cancelled" } } },
      { $group: { _id: null, totalRevenue: { $sum: "$totalPrice" } } },
    ]);

    const ordersByStatus = await Order.aggregate([
      { $group: { _id: "$status", count: { $sum: 1 } } },
    ]);

    const topSellingProducts = await Product.find({ status: "approved" })
      .sort({ soldCount: -1 })
      .limit(5)
      .select("title soldCount price");

    res.status(200).json({
      totalOrders,
      totalUsers,
      totalProducts,
      totalRevenue: revenueAgg[0]?.totalRevenue || 0,
      ordersByStatus,
      topSellingProducts,
    });
  } catch (error) {
    next(error);
  }
};
