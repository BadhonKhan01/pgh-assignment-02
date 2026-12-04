import type { Request } from "express";
import type { UpdateEventPayload } from "./event.interface";
import { eventRepository } from "./event.repository";
import AppError from "../../utils/AppError";

const getAllEvent = async (search?: string) => {
    const events = await eventRepository.getAllEvents(search);

    return events;
};

const createEvent = async (req: Request) => {
    const id = req.user?.id;
    const role = req.user?.role;
    if (role !== "organizer") {
        throw new AppError(401, "Sorry you are not authorized to create event");
    }

    const event = await eventRepository.createEvent({
        ...req.body,
        organizer_id: id,
    });

    return event;
};

const getSingleEvent = async (id: string) => {
    const event = await eventRepository.getSingleEvent(id);

    if (!event) {
        throw new AppError(404, "Event not found!");
    }

    return event;
};

const updateEvent = async (payload: UpdateEventPayload, id: string) => {
    const event = await eventRepository.updateEvent(payload, id);

    return event.rows[0];
};

const deleteEvent = async (id: string) => {
    const event = await eventRepository.deleteEvent(id);

    return event;
};

export const eventService = {
    getAllEvent,
    createEvent,
    getSingleEvent,
    updateEvent,
    deleteEvent,
};
