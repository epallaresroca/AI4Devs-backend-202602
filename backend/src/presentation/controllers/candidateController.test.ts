import { Request, Response } from 'express';
import {
    getCandidatesByPositionId,
    updateCandidateStageController,
} from './candidateController';
import {
    findCandidatesByPositionId,
    updateCandidateStage,
} from '../../application/services/candidateService';

jest.mock('../../application/services/candidateService', () => ({
    addCandidate: jest.fn(),
    findCandidateById: jest.fn(),
    findCandidatesByPositionId: jest.fn(),
    updateCandidateStage: jest.fn(),
}));

const mockedFindCandidatesByPositionId = findCandidatesByPositionId as jest.Mock;
const mockedUpdateCandidateStage = updateCandidateStage as jest.Mock;

const createResponse = () => {
    const res = {
        status: jest.fn().mockReturnThis(),
        json: jest.fn().mockReturnThis(),
    };

    return res as unknown as Response;
};

describe('getCandidatesByPositionId', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('returns 400 when the position id is not a positive integer', async () => {
        const req = { params: { id: '12abc' } } as unknown as Request;
        const res = createResponse();

        await getCandidatesByPositionId(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith({ error: 'Invalid ID format' });
        expect(mockedFindCandidatesByPositionId).not.toHaveBeenCalled();
    });

    it('returns 400 when the position id is an unsafe integer string', async () => {
        const req = { params: { id: '9007199254740993' } } as unknown as Request;
        const res = createResponse();

        await getCandidatesByPositionId(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith({ error: 'Invalid ID format' });
        expect(mockedFindCandidatesByPositionId).not.toHaveBeenCalled();
    });

    it('returns 404 when the position does not exist', async () => {
        mockedFindCandidatesByPositionId.mockResolvedValue(null);
        const req = { params: { id: '1' } } as unknown as Request;
        const res = createResponse();

        await getCandidatesByPositionId(req, res);

        expect(mockedFindCandidatesByPositionId).toHaveBeenCalledWith(1);
        expect(res.status).toHaveBeenCalledWith(404);
        expect(res.json).toHaveBeenCalledWith({ error: 'Position not found' });
    });

    it('returns 200 with an empty array when the position has no applications', async () => {
        mockedFindCandidatesByPositionId.mockResolvedValue([]);
        const req = { params: { id: '1' } } as unknown as Request;
        const res = createResponse();

        await getCandidatesByPositionId(req, res);

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith([]);
    });

    it('returns 500 when an unexpected error happens', async () => {
        mockedFindCandidatesByPositionId.mockRejectedValue(new Error('Database error'));
        const req = { params: { id: '1' } } as unknown as Request;
        const res = createResponse();

        await getCandidatesByPositionId(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ error: 'Internal Server Error' });
    });
});

describe('updateCandidateStageController', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it.each([
        [{ params: { id: '12abc' }, body: { positionId: 1, interviewStepId: 2 } }],
        [{ params: { id: '1' }, body: { positionId: '0', interviewStepId: 2 } }],
        [{ params: { id: '1' }, body: { positionId: 1, interviewStepId: '2.5' } }],
        [{ params: { id: '9007199254740993' }, body: { positionId: 1, interviewStepId: 2 } }],
        [{ params: { id: '1' }, body: { positionId: Number.MAX_SAFE_INTEGER + 1, interviewStepId: 2 } }],
        [{ params: { id: '1' }, body: { positionId: 1, interviewStepId: '9007199254740993' } }],
    ])('returns 400 when any identifier is invalid', async (requestData) => {
        const req = requestData as unknown as Request;
        const res = createResponse();

        await updateCandidateStageController(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith({ error: 'Invalid ID format' });
        expect(mockedUpdateCandidateStage).not.toHaveBeenCalled();
    });

    it.each([
        ['undefined body', undefined],
        ['null body', null],
    ])('returns 400 when the request has %s', async (_description, body) => {
        const req = { params: { id: '1' }, body } as unknown as Request;
        const res = createResponse();

        await updateCandidateStageController(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith({ error: 'Invalid ID format' });
        expect(mockedUpdateCandidateStage).not.toHaveBeenCalled();
    });

    it('returns 404 when the application does not exist', async () => {
        mockedUpdateCandidateStage.mockResolvedValue(null);
        const req = { params: { id: '1' }, body: { positionId: 2, interviewStepId: 3 } } as unknown as Request;
        const res = createResponse();

        await updateCandidateStageController(req, res);

        expect(mockedUpdateCandidateStage).toHaveBeenCalledWith(1, 2, 3);
        expect(res.status).toHaveBeenCalledWith(404);
        expect(res.json).toHaveBeenCalledWith({ error: 'Application not found' });
    });

    it('returns 404 when the interview step does not exist', async () => {
        mockedUpdateCandidateStage.mockRejectedValue(new Error('Interview step not found'));
        const req = { params: { id: '1' }, body: { positionId: 2, interviewStepId: 3 } } as unknown as Request;
        const res = createResponse();

        await updateCandidateStageController(req, res);

        expect(res.status).toHaveBeenCalledWith(404);
        expect(res.json).toHaveBeenCalledWith({ error: 'Interview step not found' });
    });

    it('returns 400 when the interview step belongs to another interview flow', async () => {
        mockedUpdateCandidateStage.mockRejectedValue(
            new Error('Interview step does not belong to the position interview flow'),
        );
        const req = { params: { id: '1' }, body: { positionId: 2, interviewStepId: 3 } } as unknown as Request;
        const res = createResponse();

        await updateCandidateStageController(req, res);

        expect(res.status).toHaveBeenCalledWith(400);
        expect(res.json).toHaveBeenCalledWith({
            error: 'Interview step does not belong to the position interview flow',
        });
    });

    it('returns 200 with the updated application stage', async () => {
        const updatedApplication = {
            applicationId: 10,
            candidateId: 1,
            positionId: 2,
            currentInterviewStep: {
                id: 3,
                name: 'Technical Interview',
                orderIndex: 2,
            },
        };
        mockedUpdateCandidateStage.mockResolvedValue(updatedApplication);
        const req = { params: { id: '1' }, body: { positionId: 2, interviewStepId: 3 } } as unknown as Request;
        const res = createResponse();

        await updateCandidateStageController(req, res);

        expect(res.status).toHaveBeenCalledWith(200);
        expect(res.json).toHaveBeenCalledWith(updatedApplication);
    });

    it('returns 500 when an unexpected error happens', async () => {
        mockedUpdateCandidateStage.mockRejectedValue(new Error('Database error'));
        const req = { params: { id: '1' }, body: { positionId: 2, interviewStepId: 3 } } as unknown as Request;
        const res = createResponse();

        await updateCandidateStageController(req, res);

        expect(res.status).toHaveBeenCalledWith(500);
        expect(res.json).toHaveBeenCalledWith({ error: 'Internal Server Error' });
    });
});
