import { Request, Response } from 'express';
import {
    addCandidate,
    findCandidateById,
    findCandidatesByPositionId,
    updateCandidateStage,
} from '../../application/services/candidateService';

const parsePositiveInteger = (value: unknown): number | null => {
    // Identifiers can arrive as path params or JSON values, but they must be complete positive integers.
    if (typeof value === 'number' && Number.isSafeInteger(value) && value > 0) {
        return value;
    }

    if (typeof value === 'string' && /^[1-9]\d*$/.test(value)) {
        const parsedValue = Number(value);

        if (Number.isSafeInteger(parsedValue) && parsedValue > 0) {
            return parsedValue;
        }
    }

    return null;
};

export const addCandidateController = async (req: Request, res: Response) => {
    try {
        const candidateData = req.body;
        const candidate = await addCandidate(candidateData);
        res.status(201).json({ message: 'Candidate added successfully', data: candidate });
    } catch (error: unknown) {
        if (error instanceof Error) {
            res.status(400).json({ message: 'Error adding candidate', error: error.message });
        } else {
            res.status(400).json({ message: 'Error adding candidate', error: 'Unknown error' });
        }
    }
};

export const getCandidateById = async (req: Request, res: Response) => {
    try {
        const id = parsePositiveInteger(req.params.id);
        if (id === null) {
            return res.status(400).json({ error: 'Invalid ID format' });
        }
        const candidate = await findCandidateById(id);
        if (!candidate) {
            return res.status(404).json({ error: 'Candidate not found' });
        }
        res.json(candidate);
    } catch (error) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

export const getCandidatesByPositionId = async (req: Request, res: Response) => {
    try {
        const id = parsePositiveInteger(req.params.id);
        if (id === null) {
            return res.status(400).json({ error: 'Invalid ID format' });
        }

        // A missing position is different from a position with no candidate applications.
        const candidates = await findCandidatesByPositionId(id);
        if (candidates === null) {
            return res.status(404).json({ error: 'Position not found' });
        }

        res.status(200).json(candidates);
    } catch (error) {
        res.status(500).json({ error: 'Internal Server Error' });
    }
};

export const updateCandidateStageController = async (req: Request, res: Response) => {
    try {
        const candidateId = parsePositiveInteger(req.params.id);
        const positionId = parsePositiveInteger(req.body?.positionId);
        const interviewStepId = parsePositiveInteger(req.body?.interviewStepId);

        // The endpoint needs all three ids to identify the application and the destination stage.
        if (candidateId === null || positionId === null || interviewStepId === null) {
            return res.status(400).json({ error: 'Invalid ID format' });
        }

        const updatedApplication = await updateCandidateStage(candidateId, positionId, interviewStepId);
        if (!updatedApplication) {
            return res.status(404).json({ error: 'Application not found' });
        }

        res.status(200).json(updatedApplication);
    } catch (error) {
        if (error instanceof Error && error.message === 'Interview step not found') {
            return res.status(404).json({ error: error.message });
        }

        if (error instanceof Error && error.message === 'Interview step does not belong to the position interview flow') {
            return res.status(400).json({ error: error.message });
        }

        res.status(500).json({ error: 'Internal Server Error' });
    }
};

export { addCandidate };
