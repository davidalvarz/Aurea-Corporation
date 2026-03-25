const multer = require('multer');
const sharp  = require('sharp');
const path   = require('path');
const fs     = require('fs');
const { v4: uuidv4 } = require('uuid');
const AppError = require('../utils/AppError');

// Ensure upload directories exist
const dirs = ['uploads/avatars', 'uploads/posts', 'uploads/stories', 'uploads/verification'];
dirs.forEach(d => fs.mkdirSync(path.join(__dirname, '..', d), { recursive: true }));

const ALLOWED_IMAGE_MIME = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const ALLOWED_VIDEO_MIME = ['video/mp4', 'video/webm'];

const storage = multer.memoryStorage();

const fileFilter = (allowVideo = false) => (req, file, cb) => {
  const allowed = allowVideo
    ? [...ALLOWED_IMAGE_MIME, ...ALLOWED_VIDEO_MIME]
    : ALLOWED_IMAGE_MIME;

  if (allowed.includes(file.mimetype)) {
    cb(null, true);
  } else {
    cb(new AppError(`Invalid file type: ${file.mimetype}`, 400), false);
  }
};

const MAX_SIZE = (parseInt(process.env.MAX_FILE_SIZE_MB) || 10) * 1024 * 1024;

// ── Multer instances ──────────────────────────────────────────
const uploadAvatar = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: fileFilter(false),
}).single('avatar');

const uploadPost = multer({
  storage,
  limits: { fileSize: MAX_SIZE },
  fileFilter: fileFilter(true),
}).array('media', 10);

const uploadVerificationDoc = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: fileFilter(false),
}).single('document');

// ── Image processing ──────────────────────────────────────────

/**
 * Process and save avatar image.
 * Returns the relative URL.
 */
const processAvatar = async (buffer, userId) => {
  const filename  = `${userId}-${uuidv4()}.webp`;
  const outputDir = path.join(__dirname, '../uploads/avatars');
  const outputPath = path.join(outputDir, filename);

  await sharp(buffer)
    .resize(400, 400, { fit: 'cover', position: 'center' })
    .webp({ quality: 85 })
    .toFile(outputPath);

  return `/uploads/avatars/${filename}`;
};

/**
 * Process and save a post image.
 * Returns the relative URL plus dimensions.
 */
const processPostImage = async (buffer, postId) => {
  const filename   = `${postId}-${uuidv4()}.webp`;
  const outputDir  = path.join(__dirname, '../uploads/posts');
  const outputPath = path.join(outputDir, filename);

  const { width, height } = await sharp(buffer)
    .resize(1080, 1080, { fit: 'inside', withoutEnlargement: true })
    .webp({ quality: 88 })
    .toFile(outputPath);

  return { url: `/uploads/posts/${filename}`, width, height };
};

/**
 * Delete a file from the uploads directory.
 */
const deleteFile = (relativePath) => {
  try {
    const fullPath = path.join(__dirname, '..', relativePath);
    if (fs.existsSync(fullPath)) fs.unlinkSync(fullPath);
  } catch { /* ignore */ }
};

module.exports = {
  uploadAvatar,
  uploadPost,
  uploadVerificationDoc,
  processAvatar,
  processPostImage,
  deleteFile,
};
