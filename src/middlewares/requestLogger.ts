import { Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';

export const requestLogger = (req: Request, res: Response, next: NextFunction) => {

    const requestId = (req.headers['x-request-id'] as string) || uuidv4();

    // Add request ID to response headers
    res.setHeader('X-Request-ID', requestId);

    // Attach to request object for use in other middlewares
    (req as any).requestId = requestId;

    const startTime = Date.now();

    res.on('finish', () => {
        const duration = Date.now() - startTime;

        console.log(JSON.stringify({
            level: 'info',
            message: 'HTTP Request',
            requestId,
            method: req.method,
            path: req.path,
            statusCode: res.statusCode,
            duration: `${duration}ms`,
            userAgent: req.get('user-agent'),
            ip: req.ip,
            timestamp: new Date().toISOString(),
        }));
    });

    next();
};