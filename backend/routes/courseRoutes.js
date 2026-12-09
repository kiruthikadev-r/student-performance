const express = require("express");
const { protect, authorize } = require("../middleware/auth");
const ctrl = require("../controllers/courseController");

const router = express.Router();
router.use(protect);

router.get("/", ctrl.listCourses);
router.post("/", authorize("admin"), ctrl.createCourse);
router.put("/:id", authorize("admin"), ctrl.updateCourse);
router.delete("/:id", authorize("admin"), ctrl.deleteCourse);

module.exports = router;
