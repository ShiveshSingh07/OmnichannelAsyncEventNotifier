import { Request, Response, NextFunction } from 'express';
import { AppError, ApiResponse } from '../types';
import { config } from '../config/env';

export const errorHandler = (
    err: Error | AppError,
    req: Request,
    res: Response,
    next: NextFunction
) => {
    // Default error values
    let statusCode = 500;
    let code = 'INTERNAL_ERROR';
    let message = 'Internal server error';
    let details: any = undefined;

    // Handle AppError instances
    if (err instanceof AppError) {
        statusCode = err.statusCode;
        code = err.code;
        message = err.message;
        details = (err as any).details;
    }

    // Handle Prisma errors
    if (err.name === 'PrismaClientKnownRequestError') {
        statusCode = 400;
        code = 'DATABASE_ERROR';
        message = 'Database operation failed';
    }

    // Handle Zod validation errors
    if (err.name === 'ZodError') {
        statusCode = 400;
        code = 'VALIDATION_ERROR';
        message = 'Validation failed';
        details = (err as any).errors;
    }

    // Handle JWT errors
    if (err.name === 'JsonWebTokenError') {
        statusCode = 401;
        code = 'INVALID_TOKEN';
        message = 'Invalid token';
    }

    if (err.name === 'TokenExpiredError') {
        statusCode = 401;
        code = 'TOKEN_EXPIRED';
        message = 'Token expired';
    }

    // Log error
    console.error('Error:', {
        message: err.message,
        code,
        statusCode,
        stack: config.nodeEnv === 'development' ? err.stack : undefined,
        path: req.path,
        method: req.method,
    });

    // Send response
    const response: ApiResponse = {
        success: false,
        error: {
            code,
            message,
            ...(details && { details }),
        },
    };

    // Include stack trace in development
    if (config.nodeEnv === 'development') {
        response.error!.details = {
            ...details,
            stack: err.stack,
        };
    }

    res.status(statusCode).json(response);
};

// Async handler wrapper to catch async errors
export const asyncHandler = (
    fn: (req: Request, res: Response, next: NextFunction) => Promise<any>
) => {
    return (req: Request, res: Response, next: NextFunction) => {
        Promise.resolve(fn(req, res, next)).catch(next);
    };
};