import type { NextFunction, Request, Response } from "express";
import sendResponse from "../utils/sendResponse";
import jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../config/env";
import { pool } from "../config/db";
import AppError from "../utils/AppError";

const auth = async (req: Request, res: Response, next: NextFunction) => {
    const token = req.headers.authorization;

    if (!token) {
        throw new AppError(401, "Unauthorized access!");
    }

    const decode = jwt.verify(token as string, config.jwt_secret) as JwtPayload;

    const user = await pool.query(`SELECT * FROM users WHERE id=$1`, [
        decode.id,
    ]);

    if (user.rowCount === 0) {
        throw new AppError(401, "Unauthorized access!");
    }

    req.user = decode;

    next();
};

export default auth;
