import type { NextFunction, Request, Response } from "express";
import { eventService } from "./event.service";
import sendResponse from "../../utils/sendResponse";
import type { IUser } from "../auth/auth.interface";

const getAllEvent = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const search = req.query.search as string | undefined;
        const events = await eventService.getAllEvent(search);

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Events retrieved successfully",
            data: events,
        });
    } catch (error: any) {
        next(error);
    }
};

const createEvent = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const event = await eventService.createEvent(req);

        sendResponse(res, {
            statusCode: 201,
            success: true,
            message: "Event created successfully",
            data: event,
        });
    } catch (error: any) {
        next(error);
    }
};

const getSingleEvent = async (
    req: Request,
    res: Response,
    next: NextFunction,
) => {
    try {
        const { id } = req.params;

        const event = await eventService.getSingleEvent(id as string);

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Event retrieved successfully",
            data: event,
        });
    } catch (error: any) {
        next(error);
    }
};

const updateEvent = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params;

        const event = await eventService.updateEvent(
            id as string,
            req.body,
            req.user as IUser,
        );

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Event updated successfully",
            data: event,
        });
    } catch (error: any) {
        next(error);
    }
};

const deleteEvent = async (req: Request, res: Response, next: NextFunction) => {
    try {
        const { id } = req.params;

        const event = await eventService.deleteEvent(
            id as string,
            req.user as IUser,
        );

        if (event.rowCount === 0) {
            throw new Error("Sorry event not found!");
        }

        sendResponse(res, {
            statusCode: 200,
            success: true,
            message: "Event deleted successfully",
            data: null,
        });
    } catch (error: any) {
        next(error);
    }
};

export const eventController = {
    getAllEvent,
    createEvent,
    getSingleEvent,
    updateEvent,
    deleteEvent,
};
