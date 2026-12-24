const multer = require("multer");
const cloudinary = require("../config/cloudinary");

// Custom minimal Cloudinary storage engine for Multer (v2 SDK compatible).
// Buffers the file in memory then streams it to Cloudinary — fine for the
// image sizes this app deals with (avatars, CVs).
class CloudinaryStorage {
  constructor({ folder = "ressora", resourceType = "image" } = {}) {
    this.folder = folder;
    this.resourceType = resourceType;
  }

  _handleFile(req, file, cb) {
    const uploadStream = cloudinary.uploader.upload_stream(
      { folder: this.folder, resource_type: this.resourceType },
      (error, result) => {
        if (error) return cb(error);
        cb(null, {
          path: result.secure_url,
          filename: result.public_id,
          size: result.bytes,
        });
      },
    );
    file.stream.pipe(uploadStream);
  }

  _removeFile(req, file, cb) {
    cloudinary.uploader.destroy(file.filename, (err) => cb(err));
  }
}

const imageFilter = (req, file, cb) => {
  const allowed = /jpeg|jpg|png|webp/;
  const isAllowed = allowed.test(file.mimetype);
  if (!isAllowed) return cb(new Error("Only jpeg, jpg, png, and webp images are allowed"));
  cb(null, true);
};

const pdfFilter = (req, file, cb) => {
  if (file.mimetype !== "application/pdf") {
    return cb(new Error("Only PDF files are allowed"));
  }
  cb(null, true);
};

const uploadAvatar = multer({
  storage: new CloudinaryStorage({ folder: "ressora/avatars" }),
  fileFilter: imageFilter,
  limits: { fileSize: 2 * 1024 * 1024, files: 1 },
});

const uploadCv = multer({
  storage: new CloudinaryStorage({ folder: "ressora/cvs", resourceType: "raw" }),
  fileFilter: pdfFilter,
  limits: { fileSize: 10 * 1024 * 1024, files: 1 },
});

module.exports = { uploadAvatar, uploadCv };
