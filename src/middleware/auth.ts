import type { NextFunction, Request, Response } from "express";
import sendResponse from "../utils/sendResponse";
import jwt, { type JwtPayload } from "jsonwebtoken";
import config from "../config/env";
import { pool } from "../config/db";

const auth = async (req: Request, res: Response, next: NextFunction) => {
    const token = req.headers.authorization;

    if (!token) {
        sendResponse(res, {
            statusCode: 401,
            success: false,
            message: "Unauthorized access!",
        });
    }

    const decode = jwt.verify(token as string, config.jwt_secret) as JwtPayload;

    const user = await pool.query(`SELECT * FROM users WHERE id=$1`, [
        decode.id,
    ]);

    if (user.rowCount === 0) {
        sendResponse(res, {
            statusCode: 404,
            success: false,
            message: "User not found!",
        });
    }

    req.user = decode;

    next();
};

export default auth;
