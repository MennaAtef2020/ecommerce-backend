const mongoose = require("mongoose");

const cartItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    quantity: { type: Number, required: true, min: 1, default: 1 },
    price: { type: Number, required: true }, // snapshot of price at add-time
  },
  { _id: false }
);

const cartSchema = new mongoose.Schema(
  {
    // Persistent cart tied to a logged in user.
    // For guests (logged out), the cart is kept on the client (localStorage)
    // and merged into this collection once they log in.
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    items: [cartItemSchema],
  },
  { timestamps: true }
);

module.exports = mongoose.model("Cart", cartSchema);
