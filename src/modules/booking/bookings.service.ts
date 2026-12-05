import AppError from "../../utils/AppError";
import type { IBooking } from "./bookings.interface";
import { bookingRepository } from "./bookings.repository";

const createBooking = async (userId: string, bookingData: IBooking) => {
    const { event_id, tickets_booked } = bookingData;

    const errors = [];

    if (!Number.isInteger(event_id) || event_id <= 0) {
        errors.push({
            field: "event_id",
            message: "Event ID must be a positive integer",
        });
    }

    if (!Number.isInteger(tickets_booked) || tickets_booked <= 0) {
        errors.push({
            field: "tickets_booked",
            message: "Tickets booked must be a positive integer",
        });
    }

    if (errors.length > 0) {
        throw new AppError(400, "Validation Error", errors);
    }

    const client = await bookingRepository.getClient();

    try {
        await client.query("BEGIN");

        const event = await bookingRepository.findEventById(
            client,
            String(event_id),
        );

        if (!event) {
            throw new AppError(404, "Event not found");
        }

        if (event.organizer_id === userId) {
            throw new AppError(403, "Organizers cannot book their own events");
        }

        if (new Date(event.date).getTime() <= Date.now()) {
            throw new AppError(400, "Event has already passed");
        }

        if (event.available_seats < tickets_booked) {
            throw new AppError(400, "Sold Out / Insufficient seats");
        }

        const total_price = Number(event.price) * Number(tickets_booked);

        await bookingRepository.updateAvailableSeats(
            client,
            String(event_id),
            String(tickets_booked),
        );

        const booking = await bookingRepository.createBooking(client, {
            event_id: String(event_id),
            attendee_id: userId,
            tickets_booked: String(tickets_booked),
            total_price,
        });

        await client.query("COMMIT");

        return booking;
    } catch (error: any) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

const getUserBookings = async (userId: number) => {
    const result = await bookingRepository.getUserBookings(userId);
    return result;
};

const cancelBooking = async (userId: number, bookingId: number) => {
    if (!Number.isInteger(bookingId) || bookingId <= 0) {
        throw new AppError(400, "Invalid booking ID");
    }

    const client = await bookingRepository.getClient();

    try {
        await client.query("BEGIN");

        const booking = await bookingRepository.findBookingById(
            client,
            bookingId,
        );

        if (!booking) {
            throw new AppError(404, "Booking not found");
        }

        if (Number(booking.attendee_id) !== Number(userId)) {
            throw new AppError(
                403,
                "You are not authorized to cancel this booking",
            );
        }

        if (booking.status === "cancelled") {
            throw new AppError(409, "Booking is already cancelled");
        }

        const event = await bookingRepository.findEventById(
            client,
            booking.event_id,
        );

        if (!event) {
            throw new AppError(404, "Event not found");
        }

        if (new Date(event.date).getTime() <= Date.now()) {
            throw new AppError(
                400,
                "Cannot cancel booking after the event has started",
            );
        }

        const updatedBooking = await bookingRepository.updateBookingStatus(
            client,
            bookingId,
        );

        await bookingRepository.restoreAvailableSeats(
            client,
            booking.event_id,
            booking.tickets_booked,
        );

        await client.query("COMMIT");

        return updatedBooking;
    } catch (error: any) {
        await client.query("ROLLBACK");
        throw error;
    } finally {
        client.release();
    }
};

export const bookingService = {
    createBooking,
    getUserBookings,
    cancelBooking,
};
