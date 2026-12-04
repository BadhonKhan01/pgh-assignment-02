export interface IEvent {
    title: string;
    description: string;
    category: string;
    date: string;
    location: string;
    total_seats: number;
    price: number;
    organizer_id?: number;
    role?: string;
}

export type UpdateEventPayload = Partial<IEvent>;
