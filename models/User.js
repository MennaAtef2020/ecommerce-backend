const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");

const addressSchema = new mongoose.Schema(
  {
    address: String,
    city: String,
    country: String,
  },
  { _id: false }
);

const userSchema = new mongoose.Schema(
  {
    firstName: { type: String, required: true, trim: true },
    lastName: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    password: { type: String, required: true, minlength: 6, select: false },
    mobilePhone: { type: String, required: true },
    profilePicture: { type: String, default: "" },

    role: {
      type: String,
      enum: ["user", "seller", "admin"],
      default: "user",
    },

    isActive: { type: Boolean, default: false }, // becomes true after email activation
    activationToken: String,
    activationTokenExpire: Date,

    resetPasswordToken: String,
    resetPasswordExpire: Date,

    birthdate: Date,
    address: addressSchema,

    wishlist: [{ type: mongoose.Schema.Types.ObjectId, ref: "Product" }],
  },
  { timestamps: true }
);

// Hash password before saving
userSchema.pre("save", async function (next) {
  if (!this.isModified("password")) return next();
  const salt = await bcrypt.genSalt(10);
  this.password = await bcrypt.hash(this.password, salt);
  next();
});

userSchema.methods.matchPassword = async function (enteredPassword) {
  return await bcrypt.compare(enteredPassword, this.password);
};

// Generate activation token (valid 24h)
userSchema.methods.generateActivationToken = function () {
  const token = crypto.randomBytes(32).toString("hex");
  this.activationToken = crypto.createHash("sha256").update(token).digest("hex");
  this.activationTokenExpire = Date.now() + 24 * 60 * 60 * 1000; // 24 hours
  return token;
};

// Generate password reset token
userSchema.methods.generateResetToken = function () {
  const token = crypto.randomBytes(32).toString("hex");
  this.resetPasswordToken = crypto.createHash("sha256").update(token).digest("hex");
  this.resetPasswordExpire = Date.now() + 60 * 60 * 1000; // 1 hour
  return token;
};

module.exports = mongoose.model("User", userSchema);
