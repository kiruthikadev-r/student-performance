const express = require("express");
const { protect, authorize } = require("../middleware/auth");
const ctrl = require("../controllers/userController");

const router = express.Router();
router.use(protect, authorize("admin"));

router.get("/", ctrl.listUsers);
router.patch("/:id/toggle-active", ctrl.toggleUserActive);
router.post("/:id/reset-password", ctrl.resetUserPassword);

module.exports = router;
