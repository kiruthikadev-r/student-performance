const catchAsync = require("../utils/catchAsync");
const Department = require("../models/Department");
const { logAction } = require("../utils/audit");

const listDepartments = catchAsync(async (req, res) => {
  const departments = await Department.find().sort({ name: 1 });
  res.json({ departments });
});

const createDepartment = catchAsync(async (req, res) => {
  const { name, code } = req.body;
  if (!name || !code) return res.status(400).json({ message: "Name and code are required" });
  const department = await Department.create({ name, code });
  await logAction(req, "create-department", { id: department._id, name });
  res.status(201).json({ department });
});

const updateDepartment = catchAsync(async (req, res) => {
  const department = await Department.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!department) return res.status(404).json({ message: "Department not found" });
  await logAction(req, "update-department", { id: department._id });
  res.json({ department });
});

const deleteDepartment = catchAsync(async (req, res) => {
  const department = await Department.findByIdAndDelete(req.params.id);
  if (!department) return res.status(404).json({ message: "Department not found" });
  await logAction(req, "delete-department", { id: department._id });
  res.json({ message: "Department deleted" });
});

module.exports = { listDepartments, createDepartment, updateDepartment, deleteDepartment };
