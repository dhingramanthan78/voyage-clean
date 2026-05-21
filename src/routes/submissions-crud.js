import { Router } from 'express';
import {
  createSubmission,
  listSubmissions,
  getSubmissionById,
  updateSubmission,
  deleteSubmission
} from '../controllers/submissionController.js';

export const submissionsCrudRouter = Router();

// Router-level middleware example
submissionsCrudRouter.use((req, res, next) => {
  req.routeGroup = 'submissions-crud';
  next();
});

submissionsCrudRouter.post('/', createSubmission);
submissionsCrudRouter.get('/', listSubmissions);
submissionsCrudRouter.get('/:id', getSubmissionById);
submissionsCrudRouter.put('/:id', updateSubmission);
submissionsCrudRouter.delete('/:id', deleteSubmission);

