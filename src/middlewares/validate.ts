import { Request, Response, NextFunction } from 'express';
import { z } from 'zod';
import { ValidationError } from '../types';

export const validate = (schema: z.ZodType) => {
    return (req: Request, res: Response, next: NextFunction) => {
        try {
            schema.parse(req.body);
            next();
        } catch (error) {
            if (error instanceof Error && error.name === 'ZodError') {
                const zodError = error as any;
                next(new ValidationError('Validation failed', zodError.errors));
            } else {
                next(error);
            }
        }
    };
};

export const validateQuery = (schema: z.ZodType) => {
    return (req: Request, res: Response, next: NextFunction) => {
        try {
            schema.parse(req.query);
            next();
        } catch (error) {
            if (error instanceof Error && error.name === 'ZodError') {
                const zodError = error as any;
                next(new ValidationError('Invalid query parameters', zodError.errors));
            } else {
                next(error);
            }
        }
    };
};