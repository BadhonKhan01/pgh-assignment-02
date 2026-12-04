import { pool } from "../../config/db";
import type { IUser } from "./auth.interface";

const signup = async (userData: IUser) => {
    const { name, email, password, role } = userData;

    const result = await pool.query(
        `INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, COALESCE($4, 'attendee')) RETURNING *`,
        [name, email, password, role],
    );

    delete result.rows[0].password;

    return result.rows[0];
};

const findUserByEmail = async (email: string) => {
    const result = await pool.query("SELECT * FROM users WHERE email = $1", [
        email,
    ]);

    return result;
};

export const authRepository = {
    signup,
    findUserByEmail,
};
