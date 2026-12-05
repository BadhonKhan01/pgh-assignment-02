import type { Request, Response, NextFunction } from "express";
import AppError from "../utils/AppError";

const globalErrorHandler = (
    err: Error & {
        statusCode?: number;
        errors?: { field: string; message: string }[];
    },
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    if (err instanceof AppError) {
        res.status(err.statusCode).json({
            success: false,
            message: err.message,
            ...(err.errors && { errors: err.errors }),
        });
        return;
    }

    res.status(500).json({
        success: false,
        message: "Internal Server Error",
    });
};

export default globalErrorHandler;
