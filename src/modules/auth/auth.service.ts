import type { IUser } from "./auth.interface";
import { authRepository } from "./auth.repository";
import config from "../../config/env";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import AppError from "../../utils/AppError";

const signup = async (userData: IUser) => {
    const { name, email, password, role } = userData;

    const errors: { field: string; message: string }[] = [];

    if (typeof name !== "string" || !name.trim()) {
        errors.push({
            field: "name",
            message: "Name is required",
        });
    }

    if (
        typeof email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
        errors.push({
            field: "email",
            message: "Please provide a valid email address",
        });
    }

    if (typeof password !== "string" || !password.trim()) {
        errors.push({
            field: "password",
            message: "Password is required",
        });
    }

    if (errors.length > 0) {
        throw new AppError(400, "Validation Error", errors);
    }

    const normalizedEmail = email.trim().toLowerCase();

    const existingUser = await authRepository.findUserByEmail(normalizedEmail);

    if (existingUser.rowCount !== 0) {
        throw new AppError(409, "Email already registered");
    }

    const hashPassword = await bcrypt.hash(password, 10);

    try {
        const user = await authRepository.signup({
            name: name.trim(),
            email: normalizedEmail,
            password: hashPassword,
            role: role ?? "attendee",
        });

        return user;
    } catch (error: any) {
        throw error;
    }
};

const login = async (userData: Pick<IUser, "email" | "password">) => {
    const { email, password } = userData;

    const errors: { field: string; message: string }[] = [];

    if (typeof email !== "string" || !email.trim()) {
        errors.push({
            field: "email",
            message: "Email is required",
        });
    }

    if (
        typeof email !== "string" ||
        !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())
    ) {
        errors.push({
            field: "email",
            message: "Please provide a valid email address",
        });
    }

    if (typeof password !== "string" || !password.trim()) {
        errors.push({
            field: "password",
            message: "Password is required",
        });
    }

    if (errors.length > 0) {
        throw new AppError(401, "Validation Error", errors);
    }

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
