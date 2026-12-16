import { Response, NextFunction } from 'express';
import jwt, { SignOptions } from 'jsonwebtoken';
import { prisma } from '../config/database';
import { config } from '../config/env';
import { AuthenticatedRequest, UnauthorizedError, ForbiddenError } from '../types';
import { UserRole } from '@prisma/client';

export const authenticate = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) => {
    try {

        const authHeader = req.headers.authorization;

        if (!authHeader || !authHeader.startsWith('Bearer ')) {
            throw new UnauthorizedError('No token provided');
        }

        const token = authHeader.substring(7);  //kinda like access token

        // Verify token
        const decoded = jwt.verify(token, config.jwtSecret) as { userId: string; tenantId: string };

        // Fetch user and tenant
        const user = await prisma.user.findUnique({
            where: { id: decoded.userId },
            include: { tenant: true },
        });

        if (!user || !user.isActive) {
            throw new UnauthorizedError('Invalid or inactive user');
        }

        if (user.tenantId !== decoded.tenantId) {
            throw new UnauthorizedError('Tenant mismatch');
        }


        req.user = user;
        req.tenant = user.tenant;

        next();
    } catch (error) {
        if (error instanceof jwt.JsonWebTokenError) {
            next(new UnauthorizedError('Invalid token'));
        } else if (error instanceof jwt.TokenExpiredError) {
            next(new UnauthorizedError('Token expired'));
        } else {
            next(error);
        }
    }
};

export const authorize = (...roles: UserRole[]) => {
    return (req: AuthenticatedRequest, res: Response, next: NextFunction) => {
        if (!req.user) {
            next(new UnauthorizedError('Authentication required'));
            return;
        }

        if (!roles.includes(req.user.role)) {
            next(new ForbiddenError('Insufficient permissions'));
            return;
        }

        next();
    };
};


export const generateToken = (userId: string, tenantId: string): string => {
    return jwt.sign({ userId, tenantId }, config.jwtSecret, {
        expiresIn: config.jwtExpiresIn as SignOptions['expiresIn'],
    });
};