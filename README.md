# EventHive API

A RESTful backend for a community event and ticket-booking platform. EventHive supports attendee and organizer accounts, event management, ticket reservations, booking history, and booking cancellation.

## Deployment & Interview Links

| Resource                          | Link                                                                                             |
| --------------------------------- | ------------------------------------------------------------------------------------------------ |
| Live API Server                   | [https://eventhive-assignment.vercel.app](https://eventhive-assignment.vercel.app)               |
| API Base Path                     | `https://eventhive-assignment.vercel.app/api/v1/`                                                |
| Video 1: JWT Authentication Flow  | [View Video](https://drive.google.com/file/d/1bO4-MW220gx-ElHHue4KszD9ufMAjZww/view?usp=sharing) |
| Video 2: Role-Based Authorization | [View Video](https://drive.google.com/file/d/1wMaxQfl4BaHuM3hrNuf-scp9HNm48W_O/view?usp=sharing) |

## Endpoint Reference

### Authentication (`/api/v1/auth`)

- `POST /api/v1/auth/signup` — Public — Register a new user (`attendee` by default, or `organizer`).
- `POST /api/v1/auth/login` — Public — Authenticate credentials and JWT token.

### Events (`/api/v1/events`)

- `POST /api/v1/events` — Organizer — Create a new event.
- `GET /api/v1/events` — Public — List all events (supports `?search=` on title/description).
- `GET /api/v1/events/:id` — Public — Fetch event details.
- `PATCH /api/v1/events/:id` — Organizer (Owner) — Update event fields and recalculate seats.
- `DELETE /api/v1/events/:id` — Organizer (Owner) — Delete event (rejected if confirmed bookings exist).

### Bookings (`/api/v1/bookings`)

- `POST /api/v1/bookings` — Authenticated — Reserve tickets and deduct available seats.
- `GET /api/v1/bookings` — Authenticated — Retrieve the current user's booking history.
- `PATCH /api/v1/bookings/:id/cancel` — Authenticated (Owner) — Cancel a booking and restore seats.

## Getting Started Locally

1. **Install packages**

    ```bash
    cd "eventhive"
    npm install
    ```

2. **Configure environment variables** in `.env`:

    ```env
    PORT=3000
    DATABASE_URL=postgresql://<user>:<password>@<host>:<port>/<database>?sslmode=require
    JWT_SECRET=your_jwt_secret
    JWT_EXPIRES_IN=7d

    ```

3. **Start the server**
    ```bash
    npm run dev
    ```
    For production:
    ```bash
    npm run build
    npm start
    ```
