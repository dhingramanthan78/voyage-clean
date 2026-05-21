import { prisma } from '../lib/prisma.js';

export function validateSubmissionInput(body) {
  const { type, formName, payload } = body || {};
  if (!type || !formName || !payload || typeof payload !== 'object') {
    return {
      ok: false,
      error: 'type, formName and payload(object) are required'
    };
  }
  return {
    ok: true,
    data: {
      type: String(type),
      formName: String(formName),
      payload
    }
  };
}

export function buildFileMetadata(files = {}) {
  const documents = {};
  for (const [field, fileList] of Object.entries(files)) {
    const file = Array.isArray(fileList) ? fileList[0] : null;
    if (!file) continue;
    documents[field] = {
      originalName: file.originalname,
      mimeType: file.mimetype,
      size: file.size
    };
  }
  return documents;
}

export async function createSubmissionRecord({ type, formName, payload }) {
  return prisma.submission.create({
    data: { type, formName, payload }
  });
}

export async function listSubmissionRecords({ type } = {}) {
  return prisma.submission.findMany({
    where: type ? { type: String(type) } : {},
    orderBy: { createdAt: 'desc' }
  });
}

export async function getSubmissionRecordById(id) {
  return prisma.submission.findUnique({ where: { id } });
}

export async function updateSubmissionRecord(id, updates) {
  const data = {};
  if (updates.type) data.type = String(updates.type);
  if (updates.formName) data.formName = String(updates.formName);
  if (updates.payload && typeof updates.payload === 'object') data.payload = updates.payload;

  return prisma.submission.update({
    where: { id },
    data
  });
}

export async function deleteSubmissionRecord(id) {
  return prisma.submission.delete({ where: { id } });
}
