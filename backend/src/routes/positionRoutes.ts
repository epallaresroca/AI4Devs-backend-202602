import { Router } from 'express';
import { getCandidatesByPositionId } from '../presentation/controllers/candidateController';

const router = Router();

// Return the flat list of candidate applications for a position kanban board.
router.get('/:id/candidates', getCandidatesByPositionId);

export default router;
