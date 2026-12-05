import { pool } from "../../config/db";
import type { IEvent, UpdateEventPayload } from "./event.interface";

const getAllEvents = async (search?: string) => {
    let query = `SELECT * FROM events`;
    const values: string[] = [];

    if (search) {
        query += ` WHERE title ILIKE $1 OR description ILIKE $1`;
        values.push(`%${search}%`);
    }

    query += ` ORDER BY created_at DESC`;

    const result = await pool.query(query, values);

    return result.rows;
};

const createEvent = async (eventData: IEvent) => {
    const {
        title,
        description,
        category,
        date,
        location,
        total_seats,
        price,
        organizer_id,
    } = eventData;

    const result = await pool.query(
        `INSERT INTO events (title, description, category, date, location, total_seats, available_seats, price, organizer_id) VALUES ($1, $2, $3, $4, $5, $6, $6, $7, $8) RETURNING *`,
        [
            title,
            description,
            category,
            date,
            location,
            total_seats,
            price,
            organizer_id,
        ],
    );

    return result.rows[0];
};

const getSingleEvent = async (id: string) => {
    const result = await pool.query(
        `SELECT 
            events.*,
            json_build_object(
                'id', users.id,
                'name', users.name,
                'email', users.email
            ) AS organizer
        FROM events
        JOIN users ON events.organizer_id = users.id
        WHERE events.id = $1`,
        [id],
    );

    return result.rows[0];
};

const updateEvent = async (payload: UpdateEventPayload, id: string) => {
    const { title, description, category, date, location, total_seats, price } =
        payload;

    const result = await pool.query(
        `UPDATE events 
        SET 
            title = COALESCE($1, title), 
            description = COALESCE($2, description), 
            category = COALESCE($3, category), 
            date = COALESCE($4, date), 
            location = COALESCE($5, location), 
            total_seats = COALESCE($6, total_seats), 
            price = COALESCE($7, price), 
            updated_at = NOW() 
        WHERE id = $8 RETURNING *;
    `,
        [
            title ?? null,
            description ?? null,
            category ?? null,
            date ?? null,
            location ?? null,
            total_seats ?? null,
            price ?? null,
            id,
        ],
    );

    return result;
};

const deleteEvent = async (id: string) => {
    const result = await pool.query(`DELETE FROM events WHERE id = $1`, [id]);
    return result;
};

export const eventRepository = {
    getAllEvents,
    createEvent,
    getSingleEvent,
    updateEvent,
    deleteEvent,
};
