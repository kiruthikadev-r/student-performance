const multer = require("multer");
const path = require("path");
const fs = require("fs");

function makeStorage(subdir) {
  const dir = path.join(__dirname, "..", "uploads", subdir);
  if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
  return multer.diskStorage({
    destination: (req, file, cb) => cb(null, dir),
    filename: (req, file, cb) => {
      const unique = `${Date.now()}-${Math.round(Math.random() * 1e9)}`;
      cb(null, `${unique}${path.extname(file.originalname)}`);
    },
  });
}

const photoUpload = multer({
  storage: makeStorage("profile-photos"),
  limits: { fileSize: 2 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (!/^image\/(png|jpe?g|webp)$/.test(file.mimetype)) {
      return cb(new Error("Only PNG/JPG/WEBP images are allowed"));
    }
    cb(null, true);
  },
});

const csvUpload = multer({
  storage: makeStorage("academic-records"),
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    const okExt = /\.(csv|xlsx|xls)$/i.test(file.originalname);
    if (!okExt) return cb(new Error("Only CSV or Excel files are allowed"));
    cb(null, true);
  },
});

module.exports = { photoUpload, csvUpload };
