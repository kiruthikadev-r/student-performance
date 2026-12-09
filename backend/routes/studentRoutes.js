const express = require("express");
const { protect, authorize } = require("../middleware/auth");
const { photoUpload } = require("../middleware/upload");
const ctrl = require("../controllers/studentController");

const router = express.Router();
router.use(protect);

router.get("/me", authorize("student"), ctrl.getMyProfile);
router.get("/", authorize("admin", "faculty"), ctrl.listStudents);
router.get("/:id", authorize("admin", "faculty", "student"), ctrl.getStudent);
router.post("/", authorize("admin"), ctrl.createStudent);
router.put("/:id", authorize("admin"), ctrl.updateStudent);
router.post("/:id/photo", authorize("admin", "faculty"), photoUpload.single("photo"), ctrl.uploadStudentPhoto);
router.patch("/:id/deactivate", authorize("admin"), ctrl.deactivateStudent);

module.exports = router;
