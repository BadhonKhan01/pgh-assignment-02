import type { PoolClient } from "pg";
import { pool } from "../../config/db";

const getClient = async () => {
    return await pool.connect();
};

const findEventById = async (client: PoolClient, eventId: string) => {
    const result = await client.query(`SELECT * FROM events WHERE id = $1`, [
        eventId,
    ]);

    return result.rows[0];
};

const updateAvailableSeats = async (
    client: PoolClient,
    eventId: string,
    ticketsBooked: string,
) => {
    const result = await client.query(
        `UPDATE events
         SET available_seats = available_seats - $1
         WHERE id = $2`,
        [ticketsBooked, eventId],
    );

    return result.rows[0];
};

export const createBooking = async (
    client: PoolClient,
    bookingData: {
        event_id: string;
        attendee_id: string;
        tickets_booked: string;
        total_price: number;
    },
) => {
    const { event_id, attendee_id, tickets_booked, total_price } = bookingData;

    const result = await client.query(
        `INSERT INTO bookings
        (event_id, attendee_id, tickets_booked, total_price, status)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING *`,
        [event_id, attendee_id, tickets_booked, total_price, "confirmed"],
    );

    return result.rows[0];
};

const getUserBookings = async (userId: number) => {
    const result = await pool.query(
        `SELECT
            b.id,
            json_build_object(
                'id', e.id,
                'title', e.title,
                'date', e.date,
                'location', e.location
            ) AS event,
            b.tickets_booked,
            b.total_price,
            b.status,
            b.created_at
        FROM bookings b
        INNER JOIN events e ON b.event_id = e.id
        WHERE b.attendee_id = $1
        ORDER BY b.created_at DESC`,
        [userId],
    );

    return result.rows;
};

const findBookingById = async (client: PoolClient, bookingId: number) => {
    const result = await client.query(
        `SELECT * FROM bookings
         WHERE id = $1`,
        [bookingId],
    );

    return result.rows[0];
};

const updateBookingStatus = async (client: PoolClient, bookingId: number) => {
    const result = await client.query(
        `UPDATE bookings
         SET status = 'cancelled',
             updated_at = NOW()
         WHERE id = $1
         RETURNING *`,
        [bookingId],
    );

    return result.rows[0];
};

const restoreAvailableSeats = async (
    client: PoolClient,
    eventId: number,
    ticketsBooked: number,
) => {
    const result = await client.query(
        `UPDATE events
         SET available_seats = available_seats + $1,
             updated_at = NOW()
         WHERE id = $2
         RETURNING available_seats`,
        [ticketsBooked, eventId],
    );

    return result.rows[0];
};

export const bookingRepository = {
    getClient,
    findEventById,
    updateAvailableSeats,
    createBooking,
    getUserBookings,
    findBookingById,
    updateBookingStatus,
    restoreAvailableSeats,
};
