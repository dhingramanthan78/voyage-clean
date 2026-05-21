import { badRequest, notFound } from '../lib/httpError.js';
import {
  validateSubmissionInput,
  createSubmissionRecord,
  listSubmissionRecords,
  getSubmissionRecordById,
  updateSubmissionRecord,
  deleteSubmissionRecord
} from '../services/submissionService.js';

export async function createSubmission(req, res, next) {
  try {
    const validation = validateSubmissionInput(req.body);
    if (!validation.ok) throw badRequest(validation.error);

    const created = await createSubmissionRecord(validation.data);
    res.status(201).json({ ok: true, submission: created });
  } catch (err) {
    next(err);
  }
}

export async function listSubmissions(req, res, next) {
  try {
    const items = await listSubmissionRecords({ type: req.query.type });
    res.json({ ok: true, count: items.length, submissions: items });
  } catch (err) {
    next(err);
  }
}

export async function getSubmissionById(req, res, next) {
  try {
    const item = await getSubmissionRecordById(req.params.id);
    if (!item) throw notFound('Submission not found');
    res.json({ ok: true, submission: item });
  } catch (err) {
    next(err);
  }
}

export async function updateSubmission(req, res, next) {
  try {
    const updated = await updateSubmissionRecord(req.params.id, req.body || {});
    res.json({ ok: true, submission: updated });
  } catch (err) {
    if (err?.code === 'P2025') return next(notFound('Submission not found'));
    next(err);
  }
}

export async function deleteSubmission(req, res, next) {
  try {
    const deleted = await deleteSubmissionRecord(req.params.id);
    res.json({ ok: true, deletedId: deleted.id });
  } catch (err) {
    if (err?.code === 'P2025') return next(notFound('Submission not found'));
    next(err);
  }
}
