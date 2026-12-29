const express = require("express");
const cors = require("cors");
const path = require("path");
const { notFound, errorHandler } = require("./middleware/errorHandler");

const authRoutes = require("./routes/authRoutes");
const userRoutes = require("./routes/userRoutes");
const departmentRoutes = require("./routes/departmentRoutes");
const courseRoutes = require("./routes/courseRoutes");
const facultyRoutes = require("./routes/facultyRoutes");
const studentRoutes = require("./routes/studentRoutes");
const academicRecordRoutes = require("./routes/academicRecordRoutes");
const datasetRoutes = require("./routes/datasetRoutes");
const mlRoutes = require("./routes/mlRoutes");
const predictionRoutes = require("./routes/predictionRoutes");
const supportRoutes = require("./routes/supportRoutes");
const analyticsRoutes = require("./routes/analyticsRoutes");
const reportRoutes = require("./routes/reportRoutes");
const notificationRoutes = require("./routes/notificationRoutes");
const auditLogRoutes = require("./routes/auditLogRoutes");
const dashboardRoutes = require("./routes/dashboardRoutes");

const app = express();

const LOCAL_DEV_ORIGIN = /^http:\/\/localhost:\d+$/;
app.use(
  cors({
    origin(origin, callback) {
      if (!origin || origin === process.env.CLIENT_URL || LOCAL_DEV_ORIGIN.test(origin)) {
        return callback(null, true);
      }
      return callback(new Error("Not allowed by CORS"));
    },
    credentials: true,
  })
);
app.use(express.json({ limit: "5mb" }));
app.use("/uploads", express.static(path.join(__dirname, "uploads")));

app.get("/api/health", (req, res) => res.json({ status: "ok" }));

app.use("/api/auth", authRoutes);
app.use("/api/users", userRoutes);
app.use("/api/departments", departmentRoutes);
app.use("/api/courses", courseRoutes);
app.use("/api/faculty", facultyRoutes);
app.use("/api/students", studentRoutes);
app.use("/api/academic-records", academicRecordRoutes);
app.use("/api/datasets", datasetRoutes);
app.use("/api/ml", mlRoutes);
app.use("/api/predictions", predictionRoutes);
app.use("/api/academic-support", supportRoutes);
app.use("/api/analytics", analyticsRoutes);
app.use("/api/reports", reportRoutes);
app.use("/api/notifications", notificationRoutes);
app.use("/api/audit-logs", auditLogRoutes);
app.use("/api/dashboard", dashboardRoutes);

app.use(notFound);
app.use(errorHandler);

module.exports = app;
