const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
require("dotenv").config();

const User = require("./models/User");

// Update these two values before running the script
const TARGET_EMAIL = "your_email@example.com";
const NEW_PASSWORD = "NewPassword123";

async function resetAdmin() {
  await mongoose.connect(process.env.MONGO_URI);

  const hashedPassword = await bcrypt.hash(NEW_PASSWORD, 10);

  const user = await User.findOneAndUpdate(
    { email: TARGET_EMAIL },
    {
      password: hashedPassword,
      role: "admin",
      isActive: true,
    },
    { new: true }
  );

  if (user) {
    console.log("Account updated successfully!");
    console.log("Email:", user.email);
    console.log("New password:", NEW_PASSWORD);
  } else {
    console.log("No account found with that email.");
  }

  await mongoose.disconnect();
  process.exit();
}

resetAdmin();
