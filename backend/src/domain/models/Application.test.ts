const mockPrisma = {
    position: {
        findUnique: jest.fn(),
    },
    application: {
        findUnique: jest.fn(),
        findMany: jest.fn(),
        findFirst: jest.fn(),
        update: jest.fn(),
        create: jest.fn(),
    },
    interviewStep: {
        findUnique: jest.fn(),
    },
};

jest.mock('@prisma/client', () => ({
    PrismaClient: jest.fn(() => mockPrisma),
}));

import { Application } from './Application';

describe('Application.findCandidateSummariesByPositionId', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('returns null when the position does not exist', async () => {
        mockPrisma.position.findUnique.mockResolvedValue(null);

        const result = await Application.findCandidateSummariesByPositionId(99);

        expect(result).toBeNull();
        expect(mockPrisma.application.findMany).not.toHaveBeenCalled();
    });

    it('returns an empty array when the position has no applications', async () => {
        mockPrisma.position.findUnique.mockResolvedValue({ id: 1 });
        mockPrisma.application.findMany.mockResolvedValue([]);

        const result = await Application.findCandidateSummariesByPositionId(1);

        expect(result).toEqual([]);
    });

    it('returns candidate application data with the average score calculated from valid scores only', async () => {
        mockPrisma.position.findUnique.mockResolvedValue({ id: 1 });
        mockPrisma.application.findMany.mockResolvedValue([
            {
                id: 10,
                candidate: {
                    id: 5,
                    firstName: 'Jane',
                    lastName: 'Smith',
                },
                interviewStep: {
                    id: 3,
                    name: 'Technical Interview',
                    orderIndex: 2,
                },
                interviews: [
                    { score: 8 },
                    { score: null },
                    { score: 6 },
                ],
            },
        ]);

        const result = await Application.findCandidateSummariesByPositionId(1);

        expect(result).toEqual([
            {
                applicationId: 10,
                candidateId: 5,
                fullName: 'Jane Smith',
                currentInterviewStep: {
                    id: 3,
                    name: 'Technical Interview',
                    orderIndex: 2,
                },
                averageScore: 7,
            },
        ]);
    });

    it('returns averageScore null when there are no valid scores', async () => {
        mockPrisma.position.findUnique.mockResolvedValue({ id: 1 });
        mockPrisma.application.findMany.mockResolvedValue([
            {
                id: 11,
                candidate: {
                    id: 6,
                    firstName: 'John',
                    lastName: 'Doe',
                },
                interviewStep: {
                    id: 2,
                    name: 'Initial Screening',
                    orderIndex: 1,
                },
                interviews: [
                    { score: null },
                    {},
                ],
            },
        ]);

        const result = await Application.findCandidateSummariesByPositionId(1);

        expect(result).toEqual([
            {
                applicationId: 11,
                candidateId: 6,
                fullName: 'John Doe',
                currentInterviewStep: {
                    id: 2,
                    name: 'Initial Screening',
                    orderIndex: 1,
                },
                averageScore: null,
            },
        ]);
    });
});

describe('Application.updateStageByCandidateAndPosition', () => {
    beforeEach(() => {
        jest.clearAllMocks();
    });

    it('returns null when the candidate application does not exist', async () => {
        mockPrisma.application.findFirst.mockResolvedValue(null);

        const result = await Application.updateStageByCandidateAndPosition(1, 2, 3);

        expect(result).toBeNull();
        expect(mockPrisma.interviewStep.findUnique).not.toHaveBeenCalled();
    });

    it('throws a not found error when the interview step does not exist', async () => {
        mockPrisma.application.findFirst.mockResolvedValue({
            id: 10,
            position: {
                interviewFlowId: 4,
            },
        });
        mockPrisma.interviewStep.findUnique.mockResolvedValue(null);

        await expect(Application.updateStageByCandidateAndPosition(1, 2, 3)).rejects.toThrow(
            'Interview step not found',
        );
    });

    it('throws a bad request error when the interview step belongs to another interview flow', async () => {
        mockPrisma.application.findFirst.mockResolvedValue({
            id: 10,
            position: {
                interviewFlowId: 4,
            },
        });
        mockPrisma.interviewStep.findUnique.mockResolvedValue({
            id: 3,
            name: 'Technical Interview',
            orderIndex: 2,
            interviewFlowId: 99,
        });

        await expect(Application.updateStageByCandidateAndPosition(1, 2, 3)).rejects.toThrow(
            'Interview step does not belong to the position interview flow',
        );
    });

    it('updates and returns the candidate application stage', async () => {
        mockPrisma.application.findFirst.mockResolvedValue({
            id: 10,
            position: {
                interviewFlowId: 4,
            },
        });
        mockPrisma.interviewStep.findUnique.mockResolvedValue({
            id: 3,
            name: 'Technical Interview',
            orderIndex: 2,
            interviewFlowId: 4,
        });
        mockPrisma.application.update.mockResolvedValue({
            id: 10,
            candidateId: 1,
            positionId: 2,
        });

        const result = await Application.updateStageByCandidateAndPosition(1, 2, 3);

        expect(mockPrisma.application.update).toHaveBeenCalledWith({
            where: { id: 10 },
            data: {
                currentInterviewStep: 3,
            },
        });
        expect(result).toEqual({
            applicationId: 10,
            candidateId: 1,
            positionId: 2,
            currentInterviewStep: {
                id: 3,
                name: 'Technical Interview',
                orderIndex: 2,
            },
        });
    });
});
