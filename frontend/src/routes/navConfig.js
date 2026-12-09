import {
  LayoutDashboard, Users, GraduationCap, Landmark, BookOpen, ClipboardList,
  UploadCloud, BrainCog, LineChart, TrendingUp, LifeBuoy, BarChart3,
  FileText, UserCog, History, UserCircle,
} from "lucide-react";

export const ADMIN_NAV = [
  { label: "Dashboard", path: "/admin", icon: LayoutDashboard },
  { label: "Students", path: "/admin/students", icon: Users },
  { label: "Faculty", path: "/admin/faculty", icon: GraduationCap },
  { label: "Departments", path: "/admin/departments", icon: Landmark },
  { label: "Courses", path: "/admin/courses", icon: BookOpen },
  { label: "Academic Records", path: "/admin/academic-records", icon: ClipboardList },
  { label: "Datasets", path: "/admin/datasets", icon: UploadCloud },
  { label: "ML Models", path: "/admin/ml-models", icon: BrainCog },
  { label: "Predict Performance", path: "/admin/predict", icon: TrendingUp },
  { label: "Predictions", path: "/admin/predictions", icon: LineChart },
  { label: "Academic Support", path: "/admin/academic-support", icon: LifeBuoy },
  { label: "Analytics", path: "/admin/analytics", icon: BarChart3 },
  { label: "Reports", path: "/admin/reports", icon: FileText },
  { label: "Users", path: "/admin/users", icon: UserCog },
  { label: "Audit Logs", path: "/admin/audit-logs", icon: History },
];

export const FACULTY_NAV = [
  { label: "Dashboard", path: "/faculty", icon: LayoutDashboard },
  { label: "My Students", path: "/faculty/students", icon: Users },
  { label: "Academic Records", path: "/faculty/academic-records", icon: ClipboardList },
  { label: "Upload Records", path: "/faculty/upload", icon: UploadCloud },
  { label: "Predict Performance", path: "/faculty/predict", icon: TrendingUp },
  { label: "Academic Support", path: "/faculty/academic-support", icon: LifeBuoy },
  { label: "Analytics", path: "/faculty/analytics", icon: BarChart3 },
  { label: "Reports", path: "/faculty/reports", icon: FileText },
];

export const STUDENT_NAV = [
  { label: "Dashboard", path: "/student", icon: LayoutDashboard },
  { label: "My Profile", path: "/student/profile", icon: UserCircle },
  { label: "Academic Records", path: "/student/academic-records", icon: ClipboardList },
  { label: "My Predictions", path: "/student/predictions", icon: LineChart },
];
