import type { NextFunction, Request, Response } from "express";
import sendResponse from "../../utils/sendResponse";
import { authService } from "./auth.service";

const signup = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = await authService.signup(req.body);

        sendResponse(res, {
            statusCode: 201,
            success: true,
            message: "User registered successfully",
            data: user,
        });
    } catch (error: any) {
        next(error);
    }
};

const login = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const user = await authService.login(req.body);

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Login successful",
            data: user,
        });
    } catch (error: any) {
        next(error);
    }
};

export const authController = {
    signup,
    login,
};
