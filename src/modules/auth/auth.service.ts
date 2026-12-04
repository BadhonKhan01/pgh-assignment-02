import type { IUser } from "./auth.interface";
import { authRepository } from "./auth.repository";
import config from "../../config/env";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import AppError from "../../utils/AppError";

const signup = async (userData: IUser) => {
    const existingUser = await authRepository.findUserByEmail(userData.email);

    if (existingUser.rowCount !== 0) {
        throw new AppError(409, "User already exists!");
    }

    const hashPassword = await bcrypt.hash(userData.password, 10);

    userData.password = hashPassword;

    const user = await authRepository.signup(userData);

    return user;
};

const login = async (userData: Pick<IUser, "email" | "password">) => {
    const { email, password } = userData;

    const user = await authRepository.findUserByEmail(email);

    if (user.rowCount === 0) {
        throw new AppError(401, "Validation Error", [
            {
                field: "Auth",
                message: "Invalid email or password",
            },
        ]);
    }

    const matchPassword = await bcrypt.compare(password, user.rows[0].password);

    if (!matchPassword) {
        throw new AppError(401, "Validation Error", [
            {
                field: "Auth",
                message: "Invalid email or password",
            },
        ]);
    }

    const jwtPayload = {
        id: user.rows[0].id,
        role: user.rows[0].role,
    };

    const token = jwt.sign(jwtPayload, config.jwt_secret, {
        expiresIn: config.jwt_expires_in,
    } as jwt.SignOptions);

    return {
        token,
        user: {
            id: user.rows[0].id,
            name: user.rows[0].name,
            email: user.rows[0].email,
            role: user.rows[0].role,
        },
    };
};

export const authService = {
    signup,
    login,
};
