import { PrismaClient } from '@prisma/client';
import { Interview } from './Interview';

const prisma = new PrismaClient();

export interface CandidateApplicationSummary {
    applicationId: number;
    candidateId: number;
    fullName: string;
    currentInterviewStep: {
        id: number;
        name: string;
        orderIndex: number;
    };
    averageScore: number | null;
}

export interface UpdatedApplicationStage {
    applicationId: number;
    candidateId: number;
    positionId: number;
    currentInterviewStep: {
        id: number;
        name: string;
        orderIndex: number;
    };
}

export class Application {
    id?: number;
    positionId: number;
    candidateId: number;
    applicationDate: Date;
    currentInterviewStep: number;
    notes?: string;
    interviews: Interview[]; // Added this line

    constructor(data: any) {
        this.id = data.id;
        this.positionId = data.positionId;
        this.candidateId = data.candidateId;
        this.applicationDate = new Date(data.applicationDate);
        this.currentInterviewStep = data.currentInterviewStep;
        this.notes = data.notes;
        this.interviews = data.interviews || []; // Added this line
    }

    async save() {
        const applicationData: any = {
            positionId: this.positionId,
            candidateId: this.candidateId,
            applicationDate: this.applicationDate,
            currentInterviewStep: this.currentInterviewStep,
            notes: this.notes,
        };

        if (this.id) {
            return await prisma.application.update({
                where: { id: this.id },
                data: applicationData,
            });
        } else {
            return await prisma.application.create({
                data: applicationData,
            });
        }
    }

    static async findOne(id: number): Promise<Application | null> {
        const data = await prisma.application.findUnique({
            where: { id: id },
        });
        if (!data) return null;
        return new Application(data);
    }

    static async findCandidateSummariesByPositionId(positionId: number): Promise<CandidateApplicationSummary[] | null> {
        const position = await prisma.position.findUnique({
            where: { id: positionId },
            select: { id: true },
        });

        // Return null so the controller can distinguish an empty position from a missing position.
        if (!position) return null;

        const applications = await prisma.application.findMany({
            where: { positionId },
            include: {
                candidate: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                    },
                },
                interviewStep: {
                    select: {
                        id: true,
                        name: true,
                        orderIndex: true,
                    },
                },
                interviews: {
                    select: {
                        score: true,
                    },
                },
            },
            orderBy: {
                applicationDate: 'asc',
            },
        });

        return applications.map((application) => {
            // Only scored interviews from this application are used, avoiding other positions for the same candidate.
            const validScores = application.interviews
                .map((interview) => interview.score)
                .filter((score): score is number => typeof score === 'number');

            const averageScore = validScores.length > 0
                ? validScores.reduce((total, score) => total + score, 0) / validScores.length
                : null;

            return {
                applicationId: application.id,
                candidateId: application.candidate.id,
                fullName: `${application.candidate.firstName} ${application.candidate.lastName}`,
                currentInterviewStep: application.interviewStep,
                averageScore,
            };
        });
    }

    static async updateStageByCandidateAndPosition(
        candidateId: number,
        positionId: number,
        interviewStepId: number,
    ): Promise<UpdatedApplicationStage | null> {
        const application = await prisma.application.findFirst({
            where: {
                candidateId,
                positionId,
            },
            include: {
                position: {
                    select: {
                        interviewFlowId: true,
                    },
                },
            },
        });

        // The endpoint identifies the application by candidate and position; no match means nothing can be moved.
        if (!application) return null;

        const interviewStep = await prisma.interviewStep.findUnique({
            where: {
                id: interviewStepId,
            },
            select: {
                id: true,
                name: true,
                orderIndex: true,
                interviewFlowId: true,
            },
        });

        if (!interviewStep) {
            throw new Error('Interview step not found');
        }

        // The new stage must belong to the same interview flow as the application's position.
        if (interviewStep.interviewFlowId !== application.position.interviewFlowId) {
            throw new Error('Interview step does not belong to the position interview flow');
        }

        const updatedApplication = await prisma.application.update({
            where: { id: application.id },
            data: {
                currentInterviewStep: interviewStep.id,
            },
        });

        return {
            applicationId: updatedApplication.id,
            candidateId: updatedApplication.candidateId,
            positionId: updatedApplication.positionId,
            currentInterviewStep: {
                id: interviewStep.id,
                name: interviewStep.name,
                orderIndex: interviewStep.orderIndex,
            },
        };
    }
}
