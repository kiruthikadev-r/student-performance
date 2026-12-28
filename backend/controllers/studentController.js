const catchAsync = require("../utils/catchAsync");
const User = require("../models/User");
const Student = require("../models/Student");
const Faculty = require("../models/Faculty");
const Course = require("../models/Course");
const { nextStudentId } = require("../utils/idGenerator");
const { logAction } = require("../utils/audit");
const { computeCurrentSemester, academicYearForSemester } = require("../utils/semesterSchedule");

// Lazily catches every active student up to the semester their joinDate
// says they should now be on (6 months per semester, see
// utils/semesterSchedule.js) — no cron job: this runs cheaply at the top of
// every student-list/dashboard read instead, same pattern as this
// workspace's other "lazy auto-advance on read" features. Only ever moves a
// student FORWARD, so a manual override made ahead of schedule (e.g. an
// admin advancing someone early) is never silently reverted.
async function syncSemesters() {
  const students = await Student.find({ isActive: true })
    .select("_id semester joinDate course")
    .populate("course", "durationYears")
    .lean();
  const ops = [];
  for (const s of students) {
    if (!s.joinDate) continue;
    const maxSemester = (s.course?.durationYears || 4) * 2;
    const computed = computeCurrentSemester(s.joinDate, { maxSemester });
    if (computed && computed > s.semester) {
      ops.push({
        updateOne: {
          filter: { _id: s._id },
          update: { semester: computed, academicYear: academicYearForSemester(computed) },
        },
      });
    }
  }
  if (ops.length) await Student.bulkWrite(ops);
}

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
  await syncSemesters();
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
  await syncSemesters();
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
  await syncSemesters();
  const student = await Student.findOne({ user: req.user._id }).populate("department course assignedFaculty");
  if (!student) return res.status(404).json({ message: "Student profile not found" });
  res.json({ student });
});

const createStudent = catchAsync(async (req, res) => {
  const {
    name, email, password, phone, gender, dateOfBirth,
    department, course, section, joinDate, assignedFaculty,
  } = req.body;

  if (!name || !email || !password || !phone || !gender || !department || !course || !joinDate) {
    return res.status(400).json({ message: "Name, email, password, phone, gender, department, course and join date are required" });
  }
  if (!["Male", "Female", "Other"].includes(gender)) {
    return res.status(400).json({ message: "Gender must be Male, Female or Other" });
  }

  const existing = await User.findOne({ email: email.toLowerCase() });
  if (existing) return res.status(409).json({ message: "A user with this email already exists" });

  const courseDoc = await Course.findById(course);
  if (!courseDoc) return res.status(404).json({ message: "Course not found" });
  const maxSemester = (courseDoc.durationYears || 4) * 2;

  // Semester/academic year are always derived from joinDate (never taken
  // from the client) — the whole point of the auto-progression feature is
  // that these can never be set to a value inconsistent with when the
  // student actually joined.
  const joined = new Date(joinDate);
  const semester = computeCurrentSemester(joined, { maxSemester });
  const academicYear = academicYearForSemester(semester);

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
    admissionYear: joined.getFullYear(),
    joinDate: joined,
    assignedFaculty: assignedFaculty || null,
  });

  await logAction(req, "create-student", { id: student._id, email });
  res.status(201).json({ student: await student.populate(["user", "department", "course", "assignedFaculty"]) });
});

const updateStudent = catchAsync(async (req, res) => {
  const student = await Student.findById(req.params.id);
  if (!student) return res.status(404).json({ message: "Student not found" });

  if (req.body.phone !== undefined && !req.body.phone) {
    return res.status(400).json({ message: "Phone number is required" });
  }
  if (req.body.gender !== undefined && !["Male", "Female", "Other"].includes(req.body.gender)) {
    return res.status(400).json({ message: "Gender must be Male, Female or Other" });
  }

  const editable = [
    "phone", "gender", "dateOfBirth", "department", "course",
    "academicYear", "semester", "section", "admissionYear", "assignedFaculty",
  ];
  for (const field of editable) {
    if (req.body[field] !== undefined) student[field] = req.body[field];
  }

  // Changing the join date re-derives semester/academic year from the new
  // date (same rule used at creation) rather than trusting a manually-sent
  // semester alongside it, so the two can never fall out of sync.
  if (req.body.joinDate !== undefined) {
    const joined = new Date(req.body.joinDate);
    const courseId = req.body.course || student.course;
    const courseDoc = await Course.findById(courseId);
    const maxSemester = (courseDoc?.durationYears || 4) * 2;
    student.joinDate = joined;
    student.admissionYear = joined.getFullYear();
    student.semester = computeCurrentSemester(joined, { maxSemester });
    student.academicYear = academicYearForSemester(student.semester);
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
  syncSemesters,
};
