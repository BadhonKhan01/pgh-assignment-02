import type { NextFunction, Request, Response } from "express";
import sendResponse from "../utils/sendResponse";
import jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../config/env";
import { pool } from "../config/db";
import AppError from "../utils/AppError";

const auth = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const authHeader = req.headers.authorization;

        if (!authHeader) {
            throw new AppError(401, "Unauthorized: Token is required");
        }

        const token = authHeader.startsWith("Bearer ")
            ? authHeader.slice(7)
            : authHeader;

        if (!token) {
            throw new AppError(401, "Unauthorized: Token is required");
        }

        let decode: string | JwtPayload;

        try {
            decode = jwt.verify(token as string, config.jwt_secret);
        } catch (error: any) {
            throw new AppError(401, "Invalid or expired token");
        }

        if (
            typeof decode !== "object" ||
            decode === null ||
            typeof decode.id !== "number" ||
            !["attendee", "organizer"].includes(decode.role)
        ) {
            throw new AppError(401, "Invalid token payload");
        }

        const user = await pool.query(`SELECT * FROM users WHERE id=$1`, [
            decode.id,
        ]);

        if (user.rowCount === 0) {
            throw new AppError(401, "Unauthorized access!");
        }

        req.user = decode;

        next();
    } catch (error: any) {
        next(error);
    }
};

export default auth;
