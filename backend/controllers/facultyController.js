const catchAsync = require("../utils/catchAsync");
const User = require("../models/User");
const Faculty = require("../models/Faculty");
const Student = require("../models/Student");
const { nextFacultyId } = require("../utils/idGenerator");
const { logAction } = require("../utils/audit");

const listFaculty = catchAsync(async (req, res) => {
  const filter = {};
  if (req.query.department) filter.department = req.query.department;
  const faculty = await Faculty.find(filter)
    .populate("user", "name email isActive lastLogin")
    .populate("department")
    .sort({ createdAt: -1 });
  res.json({ faculty });
});

const getFaculty = catchAsync(async (req, res) => {
  const faculty = await Faculty.findById(req.params.id).populate("user", "name email isActive lastLogin").populate("department");
  if (!faculty) return res.status(404).json({ message: "Faculty not found" });
  const studentCount = await Student.countDocuments({ assignedFaculty: faculty._id });
  res.json({ faculty, studentCount });
});

const createFaculty = catchAsync(async (req, res) => {
  const { name, email, password, department, designation, phone } = req.body;
  if (!name || !email || !password || !department) {
    return res.status(400).json({ message: "Name, email, password and department are required" });
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) return res.status(409).json({ message: "A user with this email already exists" });

  const user = await User.create({ name, email: email.toLowerCase(), password, role: "faculty" });
  const facultyId = await nextFacultyId();
  const faculty = await Faculty.create({ user: user._id, facultyId, department, designation, phone });

  await logAction(req, "create-faculty", { id: faculty._id, email });
  res.status(201).json({ faculty: await faculty.populate(["user", "department"]) });
});

const updateFaculty = catchAsync(async (req, res) => {
  const faculty = await Faculty.findById(req.params.id);
  if (!faculty) return res.status(404).json({ message: "Faculty not found" });

  const { name, department, designation, phone, isActive } = req.body;
  faculty.department = department ?? faculty.department;
  faculty.designation = designation ?? faculty.designation;
  faculty.phone = phone ?? faculty.phone;
  if (typeof isActive === "boolean") faculty.isActive = isActive;
  await faculty.save();

  if (name || typeof isActive === "boolean") {
    await User.findByIdAndUpdate(faculty.user, {
      ...(name ? { name } : {}),
      ...(typeof isActive === "boolean" ? { isActive } : {}),
    });
  }

  await logAction(req, "update-faculty", { id: faculty._id });
  res.json({ faculty: await faculty.populate(["user", "department"]) });
});

const deactivateFaculty = catchAsync(async (req, res) => {
  const faculty = await Faculty.findById(req.params.id);
  if (!faculty) return res.status(404).json({ message: "Faculty not found" });
  faculty.isActive = false;
  await faculty.save();
  await User.findByIdAndUpdate(faculty.user, { isActive: false });
  await logAction(req, "deactivate-faculty", { id: faculty._id });
  res.json({ message: "Faculty deactivated" });
});

module.exports = { listFaculty, getFaculty, createFaculty, updateFaculty, deactivateFaculty };
