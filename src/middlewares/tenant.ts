import { Response, NextFunction } from 'express';
import { AuthenticatedRequest, NotFoundError } from '../types';
import { prisma } from '../config/database';

// Extract tenant from subdomain or header
export const extractTenant = async (
    req: AuthenticatedRequest,
    res: Response,
    next: NextFunction
) => {
    try {
        // Option 1: From authenticated user (preferred)
        if (req.tenant) {
            return next();
        }

        // Option 2: From subdomain
        const host = req.hostname;
        const subdomain = host.split('.')[0];

        if (subdomain && subdomain !== 'www' && subdomain !== 'api') {
            const tenant = await prisma.tenant.findUnique({
                where: { slug: subdomain },
            });

            if (tenant) {
                req.tenant = tenant;
                return next();
            }
        }

        // Option 3: From header
        const tenantSlug = req.headers['x-tenant-slug'] as string;

        if (tenantSlug) {
            const tenant = await prisma.tenant.findUnique({
                where: { slug: tenantSlug },
            });

            if (tenant) {
                req.tenant = tenant;
                return next();
            }
        }

        throw new NotFoundError('Tenant');
    } catch (error) {
        next(error);
    }
};