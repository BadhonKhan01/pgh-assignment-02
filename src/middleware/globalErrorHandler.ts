import type { Request, Response, NextFunction } from "express";

const globalErrorHandler = (
    err: Error & {
        statusCode?: number;
        errors?: { field: string; message: string }[];
    },
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    const statusCode = err.statusCode || 500;

    res.status(statusCode).json({
        success: false,
        message: err.message || "Internal Server Error",
        ...(err.errors && { errors: err.errors }),
    });
};

export default globalErrorHandler;
