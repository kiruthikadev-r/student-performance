require("dotenv").config();
const mongoose = require("mongoose");
const dayjs = require("dayjs");
const connectDB = require("../config/db");
const User = require("../models/User");
const Department = require("../models/Department");
const Course = require("../models/Course");
const Faculty = require("../models/Faculty");
const Student = require("../models/Student");
const AcademicRecord = require("../models/AcademicRecord");
const Counter = require("../models/Counter");
const Prediction = require("../models/Prediction");
const MLModel = require("../models/MLModel");

function rand(min, max) {
  return Math.round((Math.random() * (max - min) + min) * 100) / 100;
}

async function run() {
  await connectDB();

  await Promise.all([
    User.deleteMany({}),
    Department.deleteMany({}),
    Course.deleteMany({}),
    Faculty.deleteMany({}),
    Student.deleteMany({}),
    AcademicRecord.deleteMany({}),
    Counter.deleteMany({}),
    Prediction.deleteMany({}),
    MLModel.deleteMany({}),
  ]);

  let studentSeq = 0;
  let facultySeq = 0;
  const nextStudentId = () => `STU${String(++studentSeq).padStart(5, "0")}`;
  const nextFacultyId = () => `FAC${String(++facultySeq).padStart(4, "0")}`;

  const admin = await User.create({
    name: process.env.ADMIN_NAME || "System Administrator",
    email: process.env.ADMIN_EMAIL || "admin@edupredict.com",
    password: process.env.ADMIN_PASSWORD || "Admin@123",
    role: "admin",
  });

  const deptDefs = [
    { name: "Computer Science", code: "CSE" },
    { name: "Electronics & Communication", code: "ECE" },
    { name: "Mechanical Engineering", code: "MECH" },
  ];
  const departments = {};
  for (const d of deptDefs) departments[d.code] = await Department.create(d);

  const courseDefs = [
    { name: "B.Tech Computer Science", code: "BTCS", department: "CSE" },
    { name: "B.Tech Electronics", code: "BTEC", department: "ECE" },
    { name: "B.Tech Mechanical", code: "BTME", department: "MECH" },
  ];
  const courses = {};
  for (const c of courseDefs) courses[c.code] = await Course.create({ name: c.name, code: c.code, department: departments[c.department]._id });

  const facultyDefs = [
    { name: "Dr. Anil Kapoor", email: "anil.faculty@edupredict.com", department: "CSE", designation: "Associate Professor" },
    { name: "Dr. Meera Pillai", email: "meera.faculty@edupredict.com", department: "ECE", designation: "Assistant Professor" },
    { name: "Dr. Ramesh Babu", email: "ramesh.faculty@edupredict.com", department: "MECH", designation: "Professor" },
  ];
  const facultyMembers = [];
  for (const f of facultyDefs) {
    const user = await User.create({ name: f.name, email: f.email, password: "Faculty@123", role: "faculty" });
    const faculty = await Faculty.create({
      user: user._id,
      facultyId: nextFacultyId(),
      department: departments[f.department]._id,
      designation: f.designation,
    });
    facultyMembers.push({ faculty, department: f.department, courseCode: f.department === "CSE" ? "BTCS" : f.department === "ECE" ? "BTEC" : "BTME" });
  }

  const firstNames = ["Aarav", "Diya", "Rohan", "Ishita", "Kabir", "Ananya", "Vihaan", "Sanya", "Arjun", "Myra", "Reyansh", "Aditi", "Dhruv", "Riya", "Sai", "Zara", "Yash", "Tara", "Kiran", "Nisha"];
  const lastNames = ["Sharma", "Verma", "Gupta", "Iyer", "Nair", "Rao", "Khan", "Patel", "Singh", "Reddy"];

  const students = [];
  let nameIdx = 0;
  let recordIdx = 0;
  for (const block of facultyMembers) {
    for (let i = 0; i < 8; i++) {
      const first = firstNames[nameIdx % firstNames.length];
      const last = lastNames[(nameIdx * 3) % lastNames.length];
      nameIdx++;
      const name = `${first} ${last}`;
      const email = `${first.toLowerCase()}.${last.toLowerCase()}${nameIdx}@student.edupredict.com`;
      const user = await User.create({ name, email, password: "Student@123", role: "student" });
      const semester = [2, 4, 6][i % 3];
      const student = await Student.create({
        user: user._id,
        studentId: nextStudentId(),
        phone: `9${String(800000000 + nameIdx).padStart(9, "0")}`,
        gender: i % 2 === 0 ? "Male" : "Female",
        department: departments[block.department]._id,
        course: courses[block.courseCode]._id,
        academicYear: Math.ceil(semester / 2),
        semester,
        section: i % 2 === 0 ? "A" : "B",
        admissionYear: dayjs().year() - Math.ceil(semester / 2),
        assignedFaculty: block.faculty._id,
      });
      students.push(student);

      // One academic record for the student's current semester, with a mix
      // of finalized (has finalExamMarks) and in-progress rows so both the
      // predictor and the "pending results" UI states have something to show.
      const attendance = rand(55, 98);
      const internal = rand(35, 95);
      const assignmentCompletion = rand(50, 100);
      const studyHours = rand(0.5, 6);
      const participation = rand(2, 10);
      const previousSemesterMarks = rand(40, 92);
      const previousExamScore = rand(40, 92);
      const practical = rand(50, 95);
      const assignmentMarks = rand(40, 95);

      // A deliberately correlated synthetic formula (not a real statistical
      // model) so final marks plausibly track the inputs — pure randomness
      // would give the ML model nothing real to learn from.
      const trueScore =
        0.25 * attendance + 0.2 * internal + 0.15 * assignmentCompletion +
        0.1 * studyHours * 5 + 0.1 * participation * 5 + 0.1 * previousExamScore +
        0.1 * practical + rand(-6, 6);
      const finalExamMarks = recordIdx % 5 === 0 ? null : Math.max(0, Math.min(100, Math.round(trueScore)));
      recordIdx++;

      await AcademicRecord.create({
        student: student._id,
        semester: student.semester,
        academicYear: student.academicYear,
        attendancePercentage: attendance,
        previousSemesterMarks,
        internalMarks: internal,
        assignmentCompletion,
        assignmentMarks,
        studyHours,
        classParticipation: participation,
        previousExamScore,
        practicalMarks: practical,
        finalExamMarks,
        enteredBy: block.faculty.user,
      });
    }
  }

  await Counter.create({ key: "studentId", seq: studentSeq });
  await Counter.create({ key: "facultyId", seq: facultySeq });

  console.log("Seed complete.");
  console.log(`Admin login: ${admin.email} / ${process.env.ADMIN_PASSWORD || "Admin@123"}`);
  console.log("Faculty logins: anil.faculty@edupredict.com, meera.faculty@edupredict.com, ramesh.faculty@edupredict.com / Faculty@123");
  console.log(`Seeded ${students.length} students, password Student@123 for all (see Students collection for emails).`);
  console.log("Note: no ML model has been trained yet — use the Admin > ML Models page to train one before running predictions.");

  await mongoose.disconnect();
}

run().catch((err) => {
  console.error("Seed failed:", err);
  process.exit(1);
});
