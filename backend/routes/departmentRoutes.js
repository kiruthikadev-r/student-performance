const express = require("express");
const { protect, authorize } = require("../middleware/auth");
const ctrl = require("../controllers/departmentController");

const router = express.Router();
router.use(protect);

router.get("/", ctrl.listDepartments);
router.post("/", authorize("admin"), ctrl.createDepartment);
router.put("/:id", authorize("admin"), ctrl.updateDepartment);
router.delete("/:id", authorize("admin"), ctrl.deleteDepartment);

module.exports = router;
