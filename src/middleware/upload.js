import multer from 'multer';

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'application/pdf']);
const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024;

const storage = multer.memoryStorage();

function fileFilter(req, file, cb) {
  if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
    return cb(new Error('Only JPEG, PNG, and PDF files are allowed'));
  }
  cb(null, true);
}

const upload = multer({
  storage,
  limits: { fileSize: MAX_FILE_SIZE_BYTES },
  fileFilter
});

export const uploadVisaDocuments = upload.fields([
  { name: 'passport', maxCount: 1 },
  { name: 'photo', maxCount: 1 }
]);

export { ALLOWED_MIME_TYPES, MAX_FILE_SIZE_BYTES };
