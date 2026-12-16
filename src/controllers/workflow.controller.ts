import { Request, Response } from 'express';
import { Prisma } from '@prisma/client'; // Adjust path if using a custom output path
import { prisma } from '../config/database';
import { sendSuccess, sendCreated, sendPaginated, sendNoContent } from '../utils/response';
import { asyncHandler } from '../middlewares/errorHandler';
import { NotFoundError, AuthenticatedRequest } from '../types';
import { CreateWorkflowInput, UpdateWorkflowInput, PaginationInput } from '../validators';

export const getWorkflows = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const tenantId = req.tenant!.id;
    const { page = 1, limit = 20, sort = 'createdAt', order = 'desc' } = req.query as unknown as PaginationInput;

    const pageNum = Number(page);
    const limitNum = Number(limit);
    const skip = (pageNum - 1) * limitNum;

    const [workflows, total] = await Promise.all([
        prisma.workflow.findMany({
            where: { tenantId },
            skip,
            take: limitNum,
            orderBy: { [sort as string]: order },
            include: {
                steps: true,
                _count: {
                    select: { notifications: true },
                },
            },
        }),
        prisma.workflow.count({ where: { tenantId } }),
    ]);

    sendPaginated(res, workflows, total, pageNum, limitNum);
});

export const getWorkflow = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const tenantId = req.tenant!.id;
    const id = req.params.id as string;

    const workflow = await prisma.workflow.findFirst({
        where: { id, tenantId },
        include: {
            steps: {
                orderBy: { stepNumber: 'asc' },
            },
            notifications: {
                take: 10,
                orderBy: { createdAt: 'desc' },
            },
            template: true,
        },
    });

    if (!workflow) {
        throw new NotFoundError('Workflow');
    }

    sendSuccess(res, workflow);
});

export const createWorkflow = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const tenantId = req.tenant!.id;
    const data = req.body as CreateWorkflowInput;

    const workflow = await prisma.workflow.create({
        data: {
            name: data.name,
            tenantId,
            templateId: data.templateId,
            config: (data.config || {}) as Prisma.InputJsonValue,
            status: 'DRAFT',
        },
        include: {
            template: true,
        },
    });

    sendCreated(res, workflow);
});

export const updateWorkflow = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const tenantId = req.tenant!.id;
    const id = req.params.id as string;
    const data = req.body as UpdateWorkflowInput;

    const existing = await prisma.workflow.findFirst({
        where: { id, tenantId },
    });

    if (!existing) {
        throw new NotFoundError('Workflow');
    }

    const workflow = await prisma.workflow.update({
        where: { id },
        data: {
            name: data.name,
            status: data.status,
            config: data.config as Prisma.InputJsonValue | undefined,
        },
        include: {
            steps: true,
        },
    });

    sendSuccess(res, workflow);
});

export const deleteWorkflow = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const tenantId = req.tenant!.id;
    const id = req.params.id as string;

    const workflow = await prisma.workflow.findFirst({
        where: { id, tenantId },
    });

    if (!workflow) {
        throw new NotFoundError('Workflow');
    }

    await prisma.workflow.delete({
        where: { id },
    });

    sendNoContent(res);
});

export const startWorkflow = asyncHandler(async (req: AuthenticatedRequest, res: Response) => {
    const tenantId = req.tenant!.id;
    const id = req.params.id as string;

    const workflow = await prisma.workflow.findFirst({
        where: { id, tenantId },
        include: {
            steps: {
                orderBy: { stepNumber: 'asc' },
            },
        },
    });

    if (!workflow) {
        throw new NotFoundError('Workflow');
    }

    // TODO: Start Temporal workflow here
    // We'll implement this in the Temporal section
    const updatedWorkflow = await prisma.workflow.update({
        where: { id },
        data: {
            status: 'ACTIVE',
            startedAt: new Date(),
        },
    });

    sendSuccess(res, {
        message: 'Workflow started',
        workflow: updatedWorkflow,
    });
});
