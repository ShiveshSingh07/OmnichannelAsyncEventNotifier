import { Request, Response, NextFunction } from 'express';
import bcrypt from 'bcryptjs';
import { prisma } from '../config/database';
import { generateToken } from '../middlewares/auth';
import { sendSuccess, sendCreated } from '../utils/response';
import { asyncHandler } from '../middlewares/errorHandler';
import { ValidationError, UnauthorizedError, ConflictError } from '../types';
import { LoginInput, RegisterInput } from '../validators';

export const login = asyncHandler(async (req: Request, res: Response) => {
    const { email, password } = req.body as LoginInput;

    // Find user
    const user = await prisma.user.findUnique({
        where: { email },
        include: { tenant: true },
    });

    if (!user || !user.passwordHash) {
        throw new UnauthorizedError('Invalid credentials');
    }

    if (!user.isActive) {
        throw new UnauthorizedError('Account is inactive');
    }

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.passwordHash);

    if (!isValidPassword) {
        throw new UnauthorizedError('Invalid credentials');
    }

    // Update last login
    await prisma.user.update({
        where: { id: user.id },
        data: { lastLoginAt: new Date() },
    });

    // Generate token
    const token = generateToken(user.id, user.tenantId);

    sendSuccess(res, {
        token,
        user: {
            id: user.id,
            email: user.email,
            name: user.name,
            role: user.role,
            tenant: {
                id: user.tenant.id,
                name: user.tenant.name,
                slug: user.tenant.slug,
            },
        },
    });
});

export const register = asyncHandler(async (req: Request, res: Response) => {
    const { email, password, name, tenantName } = req.body as RegisterInput;

    // Check if user already exists
    const existingUser = await prisma.user.findUnique({
        where: { email },
    });

    if (existingUser) {
        throw new ConflictError('User already exists');
    }

    // Create slug from tenant name
    const slug = tenantName
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/(^-|-$)/g, '');

    // Check if tenant slug exists
    const existingTenant = await prisma.tenant.findUnique({
        where: { slug },
    });

    if (existingTenant) {
        throw new ConflictError('Organization name already taken');
    }

    // Hash password
    const passwordHash = await bcrypt.hash(password, 10);

    // Create tenant and user in a transaction
    const result = await prisma.$transaction(async (tx) => {
        // Create tenant
        const tenant = await tx.tenant.create({
            data: {
                name: tenantName,
                slug,
                settings: {},
            },
        });

        // Create rate limit config
        await tx.rateLimitConfig.create({
            data: {
                tenantId: tenant.id,
                requestsPerMinute: 60,
                requestsPerHour: 1000,
                requestsPerDay: 10000,
                notificationsPerDay: 1000,
            },
        });

        // Create user
        const user = await tx.user.create({
            data: {
                email,
                name,
                passwordHash,
                role: 'OWNER',
                tenantId: tenant.id,
            },
        });

        return { user, tenant };
    });

    // Generate token
    const token = generateToken(result.user.id, result.tenant.id);

    sendCreated(res, {
        token,
        user: {
            id: result.user.id,
            email: result.user.email,
            name: result.user.name,
            role: result.user.role,
            tenant: {
                id: result.tenant.id,
                name: result.tenant.name,
                slug: result.tenant.slug,
            },
        },
    });
});

export const getMe = asyncHandler(async (req: Request, res: Response) => {
    const user = (req as any).user;

    sendSuccess(res, {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
        tenant: {
            id: user.tenant.id,
            name: user.tenant.name,
            slug: user.tenant.slug,
            plan: user.tenant.plan,
        },
    });
});