import type { Request } from "express";
import type { UpdateEventPayload } from "./event.interface";
import { eventRepository } from "./event.repository";
import AppError from "../../utils/AppError";
import type { IUser } from "../auth/auth.interface";

const getAllEvent = async (search?: string) => {
    const events = await eventRepository.getAllEvents(search);

    return events;
};

const createEvent = async (req: Request) => {
    const id = req.user?.id;
    const role = req.user?.role;
    if (role !== "organizer") {
        throw new AppError(403, "Sorry you are not authorized to create event");
    }

    const event = await eventRepository.createEvent({
        ...req.body,
        organizer_id: id,
    });

    return event;
};

const getSingleEvent = async (id: string) => {
    const eventId = validateEventId(id);

    const event = await eventRepository.getSingleEvent(String(eventId));

    if (!event) {
        throw new AppError(404, "Event not found!");
    }

    return event;
};

const validateEventId = (id: string) => {
    const eventId = Number(id);

    if (!Number.isInteger(eventId) || eventId <= 0) {
        throw new AppError(400, "Invalid event ID", [
            {
                field: "id",
                message: "Event ID must be a valid positive integer",
            },
        ]);
    }

    return eventId;
};

const updateEvent = async (
    id: string,
    payload: UpdateEventPayload,
    user: { id: string; role: string },
) => {
    const eventId = validateEventId(id);

    const existingEvent = await eventRepository.getSingleEvent(String(eventId));

    if (!existingEvent) {
        throw new AppError(404, "Event not found");
    }

    if (user.role !== "organizer") {
        throw new AppError(403, "Only organizers can update events");
    }

    if (Number(existingEvent.organizer_id) !== Number(user.id)) {
        throw new AppError(403, "You are not authorized to update this event");
    }

    if (!payload || Object.keys(payload).length === 0) {
        throw new AppError(400, "At least one field is required to update");
    }

    const event = await eventRepository.updateEvent(payload, String(eventId));

    return event.rows[0];
};

const deleteEvent = async (id: string, user: { id: string; role: string }) => {
    const eventId = validateEventId(id);

    const existingEvent = await eventRepository.getSingleEvent(String(eventId));

    if (!existingEvent) {
        throw new AppError(404, "Event not found!");
    }

    if (user.role !== "organizer") {
        throw new AppError(403, "Only organizers can update events");
    }

    if (Number(existingEvent.organizer_id) !== Number(user.id)) {
        throw new AppError(403, "You are not authorized to update this event");
    }

    const deleteEvent = await eventRepository.deleteEvent(String(eventId));

    return deleteEvent;
};

export const eventService = {
    getAllEvent,
    createEvent,
    getSingleEvent,
    updateEvent,
    deleteEvent,
};
