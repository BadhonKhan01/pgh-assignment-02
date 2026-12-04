import type { NextFunction, Request, Response } from "express";
import sendResponse from "../../utils/sendResponse";
import { bookingService } from "./bookings.service";

const createBooking = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    try {
        const { event_id, tickets_booked } = req.body;
        const userId = req.user!.id;

        const booking = await bookingService.createBooking(userId, {
            event_id,
            tickets_booked,
        });

        sendResponse(res, {
            statusCode: 201,
            success: true,
            message: "Tickets booked successfully",
            data: booking,
        });
    } catch (error: any) {
        next(error);
    }
};

const getAllBooking = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    try {
        const userId = req.user!.id;

        const booking = await bookingService.getUserBookings(userId);

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Tickets booked successfully",
            data: booking,
        });
    } catch (error: any) {
        next(error);
    }
};

const cancelBooking = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    try {
        const bookingId = Number(req.params.id);
        const userId = req.user!.id;

        const booking = await bookingService.cancelBooking(userId, bookingId);

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Booking cancelled successfully",
            data: booking,
        });
    } catch (error: any) {
        next(error);
    }
};

export const bookingContoller = {
    createBooking,
    getAllBooking,
    cancelBooking,
};
