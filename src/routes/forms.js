import { Router } from 'express';
import crypto from 'crypto';
import { badRequest } from '../lib/httpError.js';
import { dataPath, readJson, writeJsonAtomic } from '../lib/storage.js';
import { authRequired } from '../middleware/authRequired.js';
import { createSubmissionRecord, buildFileMetadata } from '../services/submissionService.js';
import { uploadVisaDocuments } from '../middleware/upload.js';
import { notifySubmission } from '../lib/emailNotifications.js';

export const formsRouter = Router();

const submissionsFile = dataPath('submissions.json');

function emitSubmissionEvent(req, submission) {
  const io = req.app.get('io');
  if (!io) return;
  const payload = {
    id: submission.id,
    type: submission.type,
    createdAt: submission.createdAt
  };
  io.to('role:admin').emit('forms:submission', payload);
  const userEmail = String(submission.email || submission.applicantEmail || '').trim().toLowerCase();
  if (userEmail) io.to(`user:${userEmail}`).emit('forms:submission', payload);
}

async function addSubmission(submission) {
  const submissions = await readJson(submissionsFile, []);
  submissions.push(submission);
  await writeJsonAtomic(submissionsFile, submissions);

  // Persist to MongoDB via Prisma when available; keep file storage as fallback.
  try {
    await createSubmissionRecord({
      type: submission.type,
      formName: submission.type,
      payload: submission
    });
  } catch {
    // ignore DB write errors to avoid breaking existing file-based flow
  }

  return submission;
}

formsRouter.post('/contact', async (req, res, next) => {
  try {
    const { name, email, phone, subject, message } = req.body || {};
    const details = {};
    if (!name) details.name = 'Name is required';
    if (!email) details.email = 'Email is required';
    if (!subject) details.subject = 'Subject is required';
    if (!message) details.message = 'Message is required';

    if (Object.keys(details).length) throw badRequest('Validation failed', details);

    const submission = {
      id: crypto.randomUUID(),
      type: 'contact',
      name: String(name).trim(),
      email: String(email).trim(),
      phone: phone ? String(phone).trim() : '',
      subject: String(subject).trim(),
      message: String(message).trim(),
      createdAt: new Date().toISOString()
    };
    const emailNotifications = await notifySubmission(submission);
    const saved = await addSubmission({ ...submission, emailNotifications });
    emitSubmissionEvent(req, saved);

    // Session-level slot tracking for current browser session
    if (!req.session.bookingSlots) req.session.bookingSlots = [];
    if (saved.preferredDate || saved.preferredTime) {
      req.session.bookingSlots.push({
        bookingId: saved.id,
        preferredDate: saved.preferredDate,
        preferredTime: saved.preferredTime,
        fullName: saved.fullName,
        createdAt: saved.createdAt
      });
    }

    res.status(201).json({ ok: true, submission: saved });
  } catch (err) {
    next(err);
  }
});

// Session data: which time slots user selected in current session
formsRouter.get('/session-booking-slots', (req, res) => {
  res.json({
    ok: true,
    sessionId: req.sessionID,
    count: req.session?.bookingSlots?.length || 0,
    slots: req.session?.bookingSlots || []
  });
});

formsRouter.post('/booking', async (req, res, next) => {
  try {
    const {
      fullName,
      email,
      phone,
      age,
      serviceType,
      preferredDate,
      preferredTime,
      message
    } = req.body || {};

    const details = {};
    if (!fullName) details.fullName = 'Full name is required';
    if (!email) details.email = 'Email is required';
    if (!phone) details.phone = 'Phone is required';
    if (!age) details.age = 'Age is required';
    if (!serviceType) details.serviceType = 'Service type is required';

    if (Object.keys(details).length) throw badRequest('Validation failed', details);

    const submission = {
      id: crypto.randomUUID(),
      type: 'booking',
      fullName: String(fullName).trim(),
      email: String(email).trim(),
      phone: String(phone).trim(),
      age: Number(age),
      serviceType: String(serviceType),
      preferredDate: preferredDate ? String(preferredDate) : '',
      preferredTime: preferredTime ? String(preferredTime) : '',
      message: message ? String(message).trim() : '',
      createdAt: new Date().toISOString()
    };
    const emailNotifications = await notifySubmission(submission);
    const saved = await addSubmission({ ...submission, emailNotifications });
    emitSubmissionEvent(req, saved);

    res.status(201).json({ ok: true, submission: saved });
  } catch (err) {
    next(err);
  }
});

formsRouter.post('/visa-application', uploadVisaDocuments, async (req, res, next) => {
  try {
    const { applicantName, applicantEmail, applicantPhone, visaType, message, country } = req.body || {};

    const details = {};
    if (!country) details.country = 'Country is required';
    if (!applicantName) details.applicantName = 'Applicant name is required';
    if (!applicantEmail) details.applicantEmail = 'Applicant email is required';
    if (!applicantPhone) details.applicantPhone = 'Applicant phone is required';
    if (!visaType) details.visaType = 'Visa type is required';
    if (Object.keys(details).length) throw badRequest('Validation failed', details);

    const documents = buildFileMetadata(req.files || {});

    const submission = {
      id: crypto.randomUUID(),
      type: 'visaApplication',
      country: String(country),
      applicantName: String(applicantName).trim(),
      applicantEmail: String(applicantEmail).trim(),
      applicantPhone: String(applicantPhone).trim(),
      visaType: String(visaType),
      message: message ? String(message).trim() : '',
      documents,
      createdAt: new Date().toISOString()
    };
    const emailNotifications = await notifySubmission(submission);
    const saved = await addSubmission({ ...submission, emailNotifications });
    emitSubmissionEvent(req, saved);

    res.status(201).json({ ok: true, submission: saved });
  } catch (err) {
    next(err);
  }
});

// Example protected route: list submissions (requires login token)
formsRouter.get('/submissions', authRequired, async (req, res, next) => {
  try {
    const submissions = await readJson(submissionsFile, []);
    res.json({ ok: true, count: submissions.length, submissions });
  } catch (err) {
    next(err);
  }
});

