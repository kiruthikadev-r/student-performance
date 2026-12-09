const express = require("express");
const { protect, authorize } = require("../middleware/auth");
const ctrl = require("../controllers/facultyController");

const router = express.Router();
router.use(protect);

router.get("/", authorize("admin"), ctrl.listFaculty);
router.get("/:id", authorize("admin"), ctrl.getFaculty);
router.post("/", authorize("admin"), ctrl.createFaculty);
router.put("/:id", authorize("admin"), ctrl.updateFaculty);
router.patch("/:id/deactivate", authorize("admin"), ctrl.deactivateFaculty);

module.exports = router;
