const catchAsync = require("../utils/catchAsync");
const generateToken = require("../utils/generateToken");
const User = require("../models/User");
const Student = require("../models/Student");
const Faculty = require("../models/Faculty");
const { logAction } = require("../utils/audit");

async function attachProfile(user) {
  const base = user.toJSON();
  if (user.role === "student") {
    base.profile = await Student.findOne({ user: user._id }).populate("department course assignedFaculty");
  } else if (user.role === "faculty") {
    base.profile = await Faculty.findOne({ user: user._id }).populate("department");
  }
  return base;
}

const login = catchAsync(async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.status(400).json({ message: "Email and password are required" });

  const user = await User.findOne({ email: email.toLowerCase() }).select("+password");
  if (!user || !user.isActive || !(await user.comparePassword(password))) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  user.lastLogin = new Date();
  await user.save();

  const token = generateToken(user._id);
  await logAction(Object.assign(req, { user }), "login", { email: user.email });
  res.json({ token, user: await attachProfile(user) });
});

const getMe = catchAsync(async (req, res) => {
  res.json({ user: await attachProfile(req.user) });
});

const changePassword = catchAsync(async (req, res) => {
  const { currentPassword, newPassword } = req.body;
  if (!currentPassword || !newPassword) {
    return res.status(400).json({ message: "Current and new password are required" });
  }
  if (newPassword.length < 6) {
    return res.status(400).json({ message: "New password must be at least 6 characters" });
  }

  const user = await User.findById(req.user._id).select("+password");
  if (!(await user.comparePassword(currentPassword))) {
    return res.status(401).json({ message: "Current password is incorrect" });
  }
  user.password = newPassword;
  await user.save();
  await logAction(req, "change-password", {});
  res.json({ message: "Password updated" });
});

module.exports = { login, getMe, changePassword };
