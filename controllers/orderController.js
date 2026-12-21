const Order = require("../models/Order");
const Cart = require("../models/Cart");
const Product = require("../models/Product");
const sendEmail = require("../utils/sendEmail");

// @desc    Checkout - create order from cart
// @route   POST /api/orders
exports.createOrder = async (req, res, next) => {
  try {
    const { shippingAddress, paymentMethod } = req.body;

    const cart = await Cart.findOne({ user: req.user._id }).populate("items.product");
    if (!cart || cart.items.length === 0) {
      return res.status(400).json({ message: "Your cart is empty" });
    }

    // Validate stock and build order items
    const orderItems = [];
    for (const item of cart.items) {
      const product = item.product;
      if (!product || product.stock < item.quantity) {
        return res.status(400).json({ message: `Insufficient stock for ${product ? product.title : "a product"}` });
      }
      orderItems.push({
        product: product._id,
        seller: product.seller,
        title: product.title,
        image: product.images[0] || "",
        price: item.price,
        quantity: item.quantity,
      });
    }

    const itemsPrice = orderItems.reduce((sum, i) => sum + i.price * i.quantity, 0);
    const shippingPrice = itemsPrice > 500 ? 0 : 50; // simple simulated shipping rule
    const totalPrice = itemsPrice + shippingPrice;

    const order = await Order.create({
      user: req.user._id,
      items: orderItems,
      shippingAddress,
      paymentMethod,
      itemsPrice,
      shippingPrice,
      totalPrice,
      status: "Pending",
      statusHistory: [{ status: "Pending" }],
      // Payment is simulated: mark as "paid" immediately unless cash_on_delivery
      isPaid: paymentMethod !== "cash_on_delivery",
      paidAt: paymentMethod !== "cash_on_delivery" ? Date.now() : undefined,
    });

    // Decrease stock & increase soldCount
    for (const item of orderItems) {
      await Product.findByIdAndUpdate(item.product, {
        $inc: { stock: -item.quantity, soldCount: item.quantity },
      });
    }

    // Clear the cart
    cart.items = [];
    await cart.save();

    // Send confirmation email
    try {
      await sendEmail({
        to: req.user.email,
        subject: "Order Confirmation",
        html: `<h2>Thank you for your order!</h2>
               <p>Order ID: ${order._id}</p>
               <p>Total: ${totalPrice} EGP</p>
               <p>We will notify you as your order status changes.</p>`,
      });
    } catch (e) {
      console.error("Failed to send order confirmation email:", e.message);
    }

    res.status(201).json(order);
  } catch (error) {
    next(error);
  }
};

// @desc    Get single order details
// @route   GET /api/orders/:id
exports.getOrderById = async (req, res, next) => {
  try {
    const order = await Order.findById(req.params.id).populate("user", "firstName lastName email");
    if (!order) return res.status(404).json({ message: "Order not found" });

    const isOwner = order.user._id.toString() === req.user._id.toString();
    const isSellerInOrder = order.items.some((i) => i.seller.toString() === req.user._id.toString());

    if (!isOwner && !isSellerInOrder && req.user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized to view this order" });
    }

    res.status(200).json(order);
  } catch (error) {
    next(error);
  }
};

// @desc    Get sales/orders for the logged in seller
// @route   GET /api/orders/seller/my-sales
exports.getSellerOrders = async (req, res, next) => {
  try {
    const orders = await Order.find({ "items.seller": req.user._id }).sort({ createdAt: -1 });
    res.status(200).json(orders);
  } catch (error) {
    next(error);
  }
};

// @desc    Update order status (seller or admin)
// @route   PUT /api/orders/:id/status
// Status flow: Pending -> Processing -> Shipped -> Delivered
exports.updateOrderStatus = async (req, res, next) => {
  try {
    const { status } = req.body;
    const validStatuses = ["Pending", "Processing", "Shipped", "Delivered", "Cancelled"];
    if (!validStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid status value" });
    }

    const order = await Order.findById(req.params.id).populate("user", "email firstName");
    if (!order) return res.status(404).json({ message: "Order not found" });

    const isSellerInOrder = order.items.some((i) => i.seller.toString() === req.user._id.toString());
    if (!isSellerInOrder && req.user.role !== "admin") {
      return res.status(403).json({ message: "Not authorized to update this order" });
    }

    order.status = status;
    order.statusHistory.push({ status });
    await order.save();

    try {
      await sendEmail({
        to: order.user.email,
        subject: "Your order status has been updated",
        html: `<p>Hi ${order.user.firstName}, your order #${order._id} is now: <b>${status}</b></p>`,
      });
    } catch (e) {
      console.error("Failed to send status update email:", e.message);
    }

    res.status(200).json(order);
  } catch (error) {
    next(error);
  }
};
