import { Routes, Route } from "react-router-dom";
import ProtectedRoute from "./components/ProtectedRoute";
import AppLayout from "./layouts/AppLayout";
import { ADMIN_NAV, FACULTY_NAV, STUDENT_NAV } from "./routes/navConfig";

import Login from "./pages/Login";
import RootRedirect from "./pages/RootRedirect";
import Profile from "./pages/Profile";

import AdminDashboard from "./pages/admin/Dashboard";
import AdminStudents from "./pages/admin/Students";
import AdminFaculty from "./pages/admin/Faculty";
import AdminDepartments from "./pages/admin/Departments";
import AdminCourses from "./pages/admin/Courses";
import AdminDatasets from "./pages/admin/Datasets";
import AdminMLModels from "./pages/admin/MLModels";
import AdminPredictions from "./pages/admin/Predictions";
import AdminUsers from "./pages/admin/Users";
import AdminAuditLogs from "./pages/admin/AuditLogs";

import FacultyDashboard from "./pages/faculty/Dashboard";
import FacultyStudents from "./pages/faculty/Students";

import StudentDetail from "./pages/shared/StudentDetail";
import AcademicRecords from "./pages/shared/AcademicRecords";
import UploadRecords from "./pages/shared/UploadRecords";
import Predict from "./pages/shared/Predict";
import AcademicSupport from "./pages/shared/AcademicSupport";
import Analytics from "./pages/shared/Analytics";
import Reports from "./pages/shared/Reports";

import StudentDashboard from "./pages/student/Dashboard";
import MyProfile from "./pages/student/MyProfile";
import StudentAcademicRecords from "./pages/student/AcademicRecords";
import StudentPredictions from "./pages/student/Predictions";

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/" element={<RootRedirect />} />

      <Route
        path="/admin"
        element={<ProtectedRoute roles={["admin"]}><AppLayout nav={ADMIN_NAV} title="Admin Dashboard" profilePath="/admin/profile" /></ProtectedRoute>}
      >
        <Route index element={<AdminDashboard />} />
        <Route path="students" element={<AdminStudents />} />
        <Route path="students/:id" element={<StudentDetail />} />
        <Route path="faculty" element={<AdminFaculty />} />
        <Route path="departments" element={<AdminDepartments />} />
        <Route path="courses" element={<AdminCourses />} />
        <Route path="academic-records" element={<AcademicRecords />} />
        <Route path="datasets" element={<AdminDatasets />} />
        <Route path="ml-models" element={<AdminMLModels />} />
        <Route path="predict" element={<Predict />} />
        <Route path="predictions" element={<AdminPredictions />} />
        <Route path="academic-support" element={<AcademicSupport />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="reports" element={<Reports />} />
        <Route path="users" element={<AdminUsers />} />
        <Route path="audit-logs" element={<AdminAuditLogs />} />
        <Route path="profile" element={<Profile />} />
      </Route>

      <Route
        path="/faculty"
        element={<ProtectedRoute roles={["faculty"]}><AppLayout nav={FACULTY_NAV} title="Faculty Dashboard" profilePath="/faculty/profile" /></ProtectedRoute>}
      >
        <Route index element={<FacultyDashboard />} />
        <Route path="students" element={<FacultyStudents />} />
        <Route path="students/:id" element={<StudentDetail />} />
        <Route path="academic-records" element={<AcademicRecords />} />
        <Route path="upload" element={<UploadRecords />} />
        <Route path="predict" element={<Predict />} />
        <Route path="academic-support" element={<AcademicSupport />} />
        <Route path="analytics" element={<Analytics />} />
        <Route path="reports" element={<Reports />} />
        <Route path="profile" element={<Profile />} />
      </Route>

      <Route
        path="/student"
        element={<ProtectedRoute roles={["student"]}><AppLayout nav={STUDENT_NAV} title="My Dashboard" profilePath="/student/account" /></ProtectedRoute>}
      >
        <Route index element={<StudentDashboard />} />
        <Route path="profile" element={<MyProfile />} />
        <Route path="academic-records" element={<StudentAcademicRecords />} />
        <Route path="predictions" element={<StudentPredictions />} />
        <Route path="account" element={<Profile />} />
      </Route>

      <Route path="*" element={<RootRedirect />} />
    </Routes>
  );
}
