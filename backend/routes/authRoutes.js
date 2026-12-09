const express = require("express");
const { protect } = require("../middleware/auth");
const { login, getMe, changePassword } = require("../controllers/authController");

const router = express.Router();

router.post("/login", login);
router.get("/me", protect, getMe);
router.post("/change-password", protect, changePassword);

module.exports = router;
