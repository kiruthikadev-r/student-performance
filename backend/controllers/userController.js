const catchAsync = require("../utils/catchAsync");
const User = require("../models/User");
const { logAction } = require("../utils/audit");

// Generic account administration ("Manage users" in spec section 4/admin
// dashboard) — separate from Student/Faculty domain-profile management,
// which has its own dedicated controllers for the richer academic fields.
const listUsers = catchAsync(async (req, res) => {
  const filter = {};
  if (req.query.role) filter.role = req.query.role;
  const users = await User.find(filter).sort({ createdAt: -1 });
  res.json({ users });
});

const toggleUserActive = catchAsync(async (req, res) => {
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: "User not found" });
  if (user.role === "admin") return res.status(400).json({ message: "Cannot deactivate an admin account" });
  user.isActive = !user.isActive;
  await user.save();
  await logAction(req, user.isActive ? "reactivate-user" : "deactivate-user", { id: user._id });
  res.json({ user });
});

const resetUserPassword = catchAsync(async (req, res) => {
  const { newPassword } = req.body;
  if (!newPassword || newPassword.length < 6) return res.status(400).json({ message: "New password must be at least 6 characters" });
  const user = await User.findById(req.params.id);
  if (!user) return res.status(404).json({ message: "User not found" });
  user.password = newPassword;
  await user.save();
  await logAction(req, "reset-user-password", { id: user._id });
  res.json({ message: "Password reset" });
});

module.exports = { listUsers, toggleUserActive, resetUserPassword };
