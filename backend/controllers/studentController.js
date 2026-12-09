const catchAsync = require("../utils/catchAsync");
const User = require("../models/User");
const Student = require("../models/Student");
const Faculty = require("../models/Faculty");
const { nextStudentId } = require("../utils/idGenerator");
const { logAction } = require("../utils/audit");

// Faculty are always scoped to their OWN Faculty._id, re-derived server-side
// from req.user — never trust a client-supplied facultyId/assignedFaculty
// filter for this (same lesson learned the hard way on PayTrack's attendance
// endpoint: a client-supplied scoping id is an information-leak waiting to
// happen for a "manager"-shaped role).
async function facultyIdFor(req) {
  const faculty = await Faculty.findOne({ user: req.user._id });
  return faculty ? faculty._id : null;
}

const listStudents = catchAsync(async (req, res) => {
  const { department, course, academicYear, semester, section, search, page = 1, limit = 20 } = req.query;
  const filter = {};

  if (req.user.role === "faculty") {
    const facultyId = await facultyIdFor(req);
    filter.assignedFaculty = facultyId;
  }

  if (department) filter.department = department;
  if (course) filter.course = course;
  if (academicYear) filter.academicYear = Number(academicYear);
  if (semester) filter.semester = Number(semester);
  if (section) filter.section = section;

  let query = Student.find(filter).populate("department course assignedFaculty");

  if (search) {
    const users = await User.find({ name: { $regex: search, $options: "i" } }).select("_id");
    query = Student.find({
      ...filter,
      $or: [{ studentId: { $regex: search, $options: "i" } }, { user: { $in: users.map((u) => u._id) } }],
    }).populate("department course assignedFaculty");
  }

  const total = await Student.countDocuments(query.getQuery());
  const students = await query
    .populate("user", "name email isActive")
    .sort({ createdAt: -1 })
    .skip((Number(page) - 1) * Number(limit))
    .limit(Number(limit));

  res.json({ students, total, page: Number(page), limit: Number(limit) });
});

const getStudent = catchAsync(async (req, res) => {
  const student = await Student.findById(req.params.id)
    .populate("user", "name email isActive lastLogin")
    .populate("department course assignedFaculty");
  if (!student) return res.status(404).json({ message: "Student not found" });

  if (req.user.role === "faculty") {
    const facultyId = await facultyIdFor(req);
    if (String(student.assignedFaculty?._id) !== String(facultyId)) {
      return res.status(403).json({ message: "Not authorized to view this student" });
    }
  }
  if (req.user.role === "student" && String(student.user._id) !== String(req.user._id)) {
    return res.status(403).json({ message: "Not authorized to view this student" });
  }

  res.json({ student });
});

const getMyProfile = catchAsync(async (req, res) => {
  const student = await Student.findOne({ user: req.user._id }).populate("department course assignedFaculty");
  if (!student) return res.status(404).json({ message: "Student profile not found" });
  res.json({ student });
});

const createStudent = catchAsync(async (req, res) => {
  const {
    name, email, password, phone, gender, dateOfBirth,
    department, course, academicYear, semester, section, admissionYear, assignedFaculty,
  } = req.body;

  if (!name || !email || !password || !department || !course || !academicYear || !semester || !admissionYear) {
    return res.status(400).json({ message: "Name, email, password, department, course, academic year, semester and admission year are required" });
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) return res.status(409).json({ message: "A user with this email already exists" });

  const user = await User.create({ name, email: email.toLowerCase(), password, role: "student" });
  const studentId = await nextStudentId();
  const student = await Student.create({
    user: user._id,
    studentId,
    phone,
    gender,
    dateOfBirth: dateOfBirth || null,
    department,
    course,
    academicYear,
    semester,
    section: section || "A",
    admissionYear,
    assignedFaculty: assignedFaculty || null,
  });

  await logAction(req, "create-student", { id: student._id, email });
  res.status(201).json({ student: await student.populate(["user", "department", "course", "assignedFaculty"]) });
});

const updateStudent = catchAsync(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) return res.status(404).json({ message: "Student not found" });

  const editable = [
    "phone", "gender", "dateOfBirth", "department", "course",
    "academicYear", "semester", "section", "admissionYear", "assignedFaculty",
  ];
  for (const field of editable) {
    if (req.body[field] !== undefined) student[field] = req.body[field];
  }
  await student.save();

  if (req.body.name) await User.findByIdAndUpdate(student.user, { name: req.body.name });

  await logAction(req, "update-student", { id: student._id });
  res.json({ student: await student.populate(["user", "department", "course", "assignedFaculty"]) });
});

const uploadStudentPhoto = catchAsync(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) return res.status(404).json({ message: "Student not found" });
  if (!req.file) return res.status(400).json({ message: "No file uploaded" });

  student.profilePhoto = `/uploads/profile-photos/${req.file.filename}`;
  await student.save();
  await logAction(req, "upload-student-photo", { id: student._id });
  res.json({ student });
});

const deactivateStudent = catchAsync(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) return res.status(404).json({ message: "Student not found" });
  student.isActive = !student.isActive;
  await student.save();
  await User.findByIdAndUpdate(student.user, { isActive: student.isActive });
  await logAction(req, student.isActive ? "reactivate-student" : "deactivate-student", { id: student._id });
  res.json({ message: student.isActive ? "Student reactivated" : "Student deactivated", student });
});

module.exports = {
  listStudents, getStudent, getMyProfile, createStudent, updateStudent, uploadStudentPhoto, deactivateStudent,
};
