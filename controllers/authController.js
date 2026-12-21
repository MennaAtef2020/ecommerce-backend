const crypto = require("crypto");
const User = require("../models/User");
const generateToken = require("../utils/generateToken");
const sendEmail = require("../utils/sendEmail");

// @desc    Register a new user
// @route   POST /api/auth/register
exports.register = async (req, res, next) => {
  try {
    const { firstName, lastName, email, password, confirmPassword, mobilePhone } = req.body;

    if (password !== confirmPassword) {
      return res.status(400).json({ message: "Password and confirm password do not match" });
    }

    const userExists = await User.findOne({ email });
    if (userExists) {
      return res.status(400).json({ message: "Email is already registered" });
    }

    const user = new User({
      firstName,
      lastName,
      email,
      password,
      mobilePhone,
      profilePicture: req.file ? `/uploads/${req.file.filename}` : "",
    });

    // generate activation token (expires in 24h)
    const activationToken = user.generateActivationToken();
    await user.save();

    const activationUrl = `${process.env.CLIENT_URL}/activate/${activationToken}`;

    try {
      await sendEmail({
        to: user.email,
        subject: "Activate your account",
        html: `<h2>Welcome ${user.firstName}!</h2>
               <p>Please click the link below to activate your account. This link expires in 24 hours.</p>
               <a href="${activationUrl}">${activationUrl}</a>`,
      });
    } catch (emailErr) {
      console.error("Failed to send activation email:", emailErr.message);
      // We don't fail registration just because email failed to send in dev environment
    }

    res.status(201).json({
      message: "Registration successful. Please check your email to activate your account.",
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Activate account via emailed token
// @route   GET /api/auth/activate/:token
exports.activateAccount = async (req, res, next) => {
  try {
    const hashedToken = crypto.createHash("sha256").update(req.params.token).digest("hex");

    const user = await User.findOne({
      activationToken: hashedToken,
      activationTokenExpire: { $gt: Date.now() },
    });

    if (!user) {
      return res.status(400).json({ message: "Activation link is invalid or has expired" });
    }

    user.isActive = true;
    user.activationToken = undefined;
    user.activationTokenExpire = undefined;
    await user.save();

    res.status(200).json({ message: "Account activated successfully. You can now log in." });
  } catch (error) {
    next(error);
  }
};

// @desc    Login user
// @route   POST /api/auth/login
exports.login = async (req, res, next) => {
  try {
    const { email, password } = req.body;

    const user = await User.findOne({ email }).select("+password");
    if (!user || !(await user.matchPassword(password))) {
      return res.status(401).json({ message: "Invalid email or password" });
    }

    if (!user.isActive) {
      return res.status(403).json({ message: "Please activate your account first via the email we sent you" });
    }

    res.status(200).json({
      token: generateToken(user._id),
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        role: user.role,
        profilePicture: user.profilePicture,
      },
    });
  } catch (error) {
    next(error);
  }
};

// @desc    Request password reset link
// @route   POST /api/auth/forgot-password
exports.forgotPassword = async (req, res, next) => {
  try {
    const user = await User.findOne({ email: req.body.email });
    if (!user) {
      // Do not reveal whether email exists, for security
      return res.status(200).json({ message: "If that email exists, a reset link has been sent." });
    }

    const resetToken = user.generateResetToken();
    await user.save();

    const resetUrl = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;

    await sendEmail({
      to: user.email,
      subject: "Password Reset Request",
      html: `<p>You requested a password reset. This link expires in 1 hour.</p>
             <a href="${resetUrl}">${resetUrl}</a>`,
    });

    res.status(200).json({ message: "If that email exists, a reset link has been sent." });
  } catch (error) {
    next(error);
  }
};

// @desc    Reset password using token
// @route   POST /api/auth/reset-password/:token
exports.resetPassword = async (req, res, next) => {
  try {
    const hashedToken = crypto.createHash("sha256").update(req.params.token).digest("hex");

    const user = await User.findOne({
      resetPasswordToken: hashedToken,
      resetPasswordExpire: { $gt: Date.now() },
    }).select("+password");

    if (!user) {
      return res.status(400).json({ message: "Reset link is invalid or has expired" });
    }

    user.password = req.body.password;
    user.resetPasswordToken = undefined;
    user.resetPasswordExpire = undefined;
    await user.save();

    res.status(200).json({ message: "Password has been reset successfully. You can now log in." });
  } catch (error) {
    next(error);
  }
};
