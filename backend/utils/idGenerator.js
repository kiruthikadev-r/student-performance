const Counter = require("../models/Counter");

// Atomic per-key sequence generator, same pattern used for employeeId/
// tokenNo in sibling projects — avoids collisions under concurrent creates.
async function nextSequence(key) {
  const doc = await Counter.findOneAndUpdate(
    { key },
    { $inc: { seq: 1 } },
    { upsert: true, new: true }
  );
  return doc.seq;
}

async function nextStudentId() {
  const seq = await nextSequence("studentId");
  return `STU${String(seq).padStart(5, "0")}`;
}

async function nextFacultyId() {
  const seq = await nextSequence("facultyId");
  return `FAC${String(seq).padStart(4, "0")}`;
}

module.exports = { nextSequence, nextStudentId, nextFacultyId };
