const catchAsync = require("../utils/catchAsync");
const Course = require("../models/Course");
const { logAction } = require("../utils/audit");

const listCourses = catchAsync(async (req, res) => {
  const filter = {};
  if (req.query.department) filter.department = req.query.department;
  const courses = await Course.find(filter).populate("department").sort({ name: 1 });
  res.json({ courses });
});

const createCourse = catchAsync(async (req, res) => {
  const { name, code, department, durationYears } = req.body;
  if (!name || !code || !department) return res.status(400).json({ message: "Name, code and department are required" });
  const course = await Course.create({ name, code, department, durationYears });
  await logAction(req, "create-course", { id: course._id, name });
  res.status(201).json({ course });
});

const updateCourse = catchAsync(async (req, res) => {
  const course = await Course.findByIdAndUpdate(req.params.id, req.body, { new: true, runValidators: true });
  if (!course) return res.status(404).json({ message: "Course not found" });
  await logAction(req, "update-course", { id: course._id });
  res.json({ course });
});

const deleteCourse = catchAsync(async (req, res) => {
  const course = await Course.findByIdAndDelete(req.params.id);
  if (!course) return res.status(404).json({ message: "Course not found" });
  await logAction(req, "delete-course", { id: course._id });
  res.json({ message: "Course deleted" });
});

module.exports = { listCourses, createCourse, updateCourse, deleteCourse };
