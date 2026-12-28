// Automatic semester progression, 6 months per semester, anchored to the
// fixed academic calendar halves Jun-Nov and Dec-May (not an offset from the
// student's own join date) — per the spec example: joining in June 2026
// means Jun-Nov 2026 is semester 1, Dec 2026 rolls into semester 2, and
// June 2027 rolls into semester 3, and so on every 6 months automatically.
//
// halfYearIndex() maps any date onto a strictly increasing integer, one per
// academic half-year, so "how many halves apart" is just a subtraction —
// Dec of year Y and Jan-May of year Y+1 intentionally land on the same
// index since they're one continuous Dec-May half.
function halfYearIndex(date) {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = d.getMonth(); // 0-11
  if (m >= 5 && m <= 10) return y * 2; // Jun(5)-Nov(10)
  if (m === 11) return y * 2 + 1; // Dec starts the Dec-May half
  return (y - 1) * 2 + 1; // Jan(0)-May(4) continues the previous year's Dec-May half
}

// Semester the student should currently be on, given when they joined.
// Clamped to [1, maxSemester] — never advances a student past the last
// semester of their course just because time has passed.
function computeCurrentSemester(joinDate, { now = new Date(), maxSemester = 8 } = {}) {
  if (!joinDate) return null;
  const elapsed = halfYearIndex(now) - halfYearIndex(joinDate);
  const semester = elapsed + 1;
  return Math.min(Math.max(semester, 1), maxSemester);
}

function academicYearForSemester(semester) {
  return Math.max(1, Math.ceil(semester / 2));
}

module.exports = { halfYearIndex, computeCurrentSemester, academicYearForSemester };
