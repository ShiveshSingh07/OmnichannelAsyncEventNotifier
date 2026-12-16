import { Response } from 'express';
import { ApiResponse, PaginationMeta } from '../types';

export const sendSuccess = <T>(
    res: Response,
    data: T,
    statusCode: number = 200,
    meta?: PaginationMeta
) => {
    const response: ApiResponse<T> = {
        success: true,
        data,
        ...(meta && { meta }),
    };

    res.status(statusCode).json(response);
};

export const sendCreated = <T>(res: Response, data: T) => {
    sendSuccess(res, data, 201);
};

export const sendNoContent = (res: Response) => {
    res.status(204).send();
};

export const sendPaginated = <T>(
    res: Response,
    data: T[],
    total: number,
    page: number,
    limit: number
) => {
    const totalPages = Math.ceil(total / limit);

    const meta: PaginationMeta = {
        page,
        limit,
        total,
        totalPages,
    };

    sendSuccess(res, data, 200, meta);
};