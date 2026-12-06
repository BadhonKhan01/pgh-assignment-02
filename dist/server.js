
      import { createRequire } from 'module';
      const require = createRequire(import.meta.url);
    

// src/app.ts
import express from "express";

// src/modules/auth/auth.route.ts
import { Router } from "express";

// src/utils/sendResponse.ts
var sendResponse = (res, data) => {
  res.status(data.statusCode).json({
    success: data.success,
    message: data.message,
    data: data.data,
    error: data.error
  });
};
var sendResponse_default = sendResponse;

// src/config/db.ts
import { Pool } from "pg";

// src/config/env.ts
import dotenv from "dotenv";
import path from "path";
dotenv.config({
  path: path.join(process.cwd(), ".env")
});
var config = {
  port: process.env.PORT,
  database_url: process.env.DATABASE_URL,
  jwt_secret: process.env.JWT_SECRET,
  jwt_expires_in: process.env.JWT_EXPIRES_IN
};
var env_default = config;

// src/config/db.ts
var pool = new Pool({
  connectionString: env_default.database_url
});
var initDB = async () => {
  try {
    await pool.query(`
            CREATE TABLE IF NOT EXISTS users(
            id SERIAL PRIMARY KEY,
            name VARCHAR(255) NOT NULL,
            email VARCHAR(255) UNIQUE NOT NULL,
            password VARCHAR(255) NOT NULL,
            role VARCHAR(20) DEFAULT 'attendee' CHECK (role IN ('attendee', 'organizer')),
            created_at TIMESTAMP DEFAULT NOW(),
            updated_at TIMESTAMP DEFAULT NOW()    
        );`);
    await pool.query(`
            CREATE TABLE IF NOT EXISTS events(
            id SERIAL PRIMARY KEY,
            title VARCHAR(255) NOT NULL,
            description TEXT NOT NULL,
            category VARCHAR(255) NOT NULL,
            date VARCHAR(255),
            location TEXT NOT NULL,
            total_seats INTEGER NOT NULL CHECK (total_seats > 0),
            available_seats INTEGER NOT NULL CHECK (
                available_seats >= 0 AND available_seats <= total_seats
            ),
            price NUMERIC(10, 2) NOT NULL CHECK (price >= 0),
            organizer_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
            created_at TIMESTAMP DEFAULT NOW(),
            updated_at TIMESTAMP DEFAULT NOW()    
        );`);
    await pool.query(`
            CREATE TABLE IF NOT EXISTS bookings (
            id SERIAL PRIMARY KEY,
            event_id INTEGER NOT NULL REFERENCES events(id) ON DELETE CASCADE,
            attendee_id INTEGER NOT NULL REFERENCES users(id),
            tickets_booked INTEGER NOT NULL CHECK (tickets_booked > 0),
            total_price NUMERIC(10, 2) NOT NULL CHECK (total_price >= 0),
            status VARCHAR(20) NOT NULL DEFAULT 'confirmed' CHECK (status IN ('confirmed', 'cancelled')),
            created_at TIMESTAMP DEFAULT NOW(),
            updated_at TIMESTAMP DEFAULT NOW()
        );`);
    console.log("Database connected!");
  } catch (error) {
    console.log(error);
  }
};

// src/modules/auth/auth.repository.ts
var signup = async (userData) => {
  const { name, email, password, role } = userData;
  const result = await pool.query(
    `INSERT INTO users (name, email, password, role) VALUES ($1, $2, $3, COALESCE($4, 'attendee')) RETURNING *`,
    [name, email, password, role]
  );
  delete result.rows[0].password;
  return result.rows[0];
};
var findUserByEmail = async (email) => {
  const result = await pool.query("SELECT * FROM users WHERE email = $1", [
    email
  ]);
  return result;
};
var authRepository = {
  signup,
  findUserByEmail
};

// src/modules/auth/auth.service.ts
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";

// src/utils/AppError.ts
var AppError = class extends Error {
  statusCode;
  errors;
  constructor(statusCode, message, errors) {
    super(message);
    this.statusCode = statusCode;
    if (errors !== void 0) {
      this.errors = errors;
    }
    this.name = "AppError";
    Error.captureStackTrace(this, this.constructor);
  }
};
var AppError_default = AppError;

// src/modules/auth/auth.service.ts
var signup2 = async (userData) => {
  const { name, email, password, role } = userData;
  const errors = [];
  if (typeof name !== "string" || !name.trim()) {
    errors.push({
      field: "name",
      message: "Name is required"
    });
  }
  if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    errors.push({
      field: "email",
      message: "Please provide a valid email address"
    });
  }
  if (typeof password !== "string" || !password.trim()) {
    errors.push({
      field: "password",
      message: "Password is required"
    });
  }
  if (errors.length > 0) {
    throw new AppError_default(400, "Validation Error", errors);
  }
  const normalizedEmail = email.trim().toLowerCase();
  const existingUser = await authRepository.findUserByEmail(normalizedEmail);
  if (existingUser.rowCount !== 0) {
    throw new AppError_default(409, "Email already registered");
  }
  const hashPassword = await bcrypt.hash(password, 10);
  try {
    const user = await authRepository.signup({
      name: name.trim(),
      email: normalizedEmail,
      password: hashPassword,
      role: role ?? "attendee"
    });
    return user;
  } catch (error) {
    throw error;
  }
};
var login = async (userData) => {
  const { email, password } = userData;
  const errors = [];
  if (typeof email !== "string" || !email.trim()) {
    errors.push({
      field: "email",
      message: "Email is required"
    });
  }
  if (typeof email !== "string" || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
    errors.push({
      field: "email",
      message: "Please provide a valid email address"
    });
  }
  if (typeof password !== "string" || !password.trim()) {
    errors.push({
      field: "password",
      message: "Password is required"
    });
  }
  if (errors.length > 0) {
    throw new AppError_default(401, "Validation Error", errors);
  }
  const user = await authRepository.findUserByEmail(email);
  if (user.rowCount === 0) {
    throw new AppError_default(401, "Validation Error", [
      {
        field: "Auth",
        message: "Invalid email or password"
      }
    ]);
  }
  const matchPassword = await bcrypt.compare(password, user.rows[0].password);
  if (!matchPassword) {
    throw new AppError_default(401, "Validation Error", [
      {
        field: "Auth",
        message: "Invalid email or password"
      }
    ]);
  }
  const jwtPayload = {
    id: user.rows[0].id,
    role: user.rows[0].role
  };
  const token = jwt.sign(jwtPayload, env_default.jwt_secret, {
    expiresIn: env_default.jwt_expires_in
  });
  return {
    token,
    user: {
      id: user.rows[0].id,
      name: user.rows[0].name,
      email: user.rows[0].email,
      role: user.rows[0].role
    }
  };
};
var authService = {
  signup: signup2,
  login
};

// src/modules/auth/auth.controller.ts
var signup3 = async (req, res, next) => {
  try {
    const user = await authService.signup(req.body);
    sendResponse_default(res, {
      statusCode: 201,
      success: true,
      message: "User registered successfully",
      data: user
    });
  } catch (error) {
    next(error);
  }
};
var login2 = async (req, res, next) => {
  try {
    const user = await authService.login(req.body);
    sendResponse_default(res, {
      statusCode: 200,
      success: true,
      message: "Login successful",
      data: user
    });
  } catch (error) {
    next(error);
  }
};
var authController = {
  signup: signup3,
  login: login2
};

// src/modules/auth/auth.route.ts
var router = Router();
router.post("/signup", authController.signup);
router.post("/login", authController.login);
var authRouter = router;

// src/modules/event/event.route.ts
import { Router as Router2 } from "express";

// src/modules/event/event.repository.ts
var getAllEvents = async (search) => {
  let query = `SELECT * FROM events`;
  const values = [];
  if (search) {
    query += ` WHERE title ILIKE $1 OR description ILIKE $1`;
    values.push(`%${search}%`);
  }
  query += ` ORDER BY created_at DESC`;
  const result = await pool.query(query, values);
  return result.rows;
};
var createEvent = async (eventData) => {
  const {
    title,
    description,
    category,
    date,
    location,
    total_seats,
    price,
    organizer_id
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
      organizer_id
    ]
  );
  return result.rows[0];
};
var getSingleEvent = async (id) => {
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
    [id]
  );
  return result.rows[0];
};
var updateEvent = async (payload, id) => {
  const { title, description, category, date, location, total_seats, price } = payload;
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
      id
    ]
  );
  return result;
};
var deleteEvent = async (id) => {
  const result = await pool.query(`DELETE FROM events WHERE id = $1`, [id]);
  return result;
};
var eventRepository = {
  getAllEvents,
  createEvent,
  getSingleEvent,
  updateEvent,
  deleteEvent
};

// src/modules/event/event.service.ts
var getAllEvent = async (search) => {
  const events = await eventRepository.getAllEvents(search);
  return events;
};
var createEvent2 = async (req) => {
  const id = req.user?.id;
  const role = req.user?.role;
  if (role !== "organizer") {
    throw new AppError_default(403, "Sorry you are not authorized to create event");
  }
  const event = await eventRepository.createEvent({
    ...req.body,
    organizer_id: id
  });
  return event;
};
var getSingleEvent2 = async (id) => {
  const eventId = validateEventId(id);
  const event = await eventRepository.getSingleEvent(String(eventId));
  if (!event) {
    throw new AppError_default(404, "Event not found!");
  }
  return event;
};
var validateEventId = (id) => {
  const eventId = Number(id);
  if (!Number.isInteger(eventId) || eventId <= 0) {
    throw new AppError_default(400, "Invalid event ID", [
      {
        field: "id",
        message: "Event ID must be a valid positive integer"
      }
    ]);
  }
  return eventId;
};
var updateEvent2 = async (id, payload, user) => {
  const eventId = validateEventId(id);
  const existingEvent = await eventRepository.getSingleEvent(String(eventId));
  if (!existingEvent) {
    throw new AppError_default(404, "Event not found");
  }
  if (user.role !== "organizer") {
    throw new AppError_default(403, "Only organizers can update events");
  }
  if (Number(existingEvent.organizer_id) !== Number(user.id)) {
    throw new AppError_default(403, "You are not authorized to update this event");
  }
  if (!payload || Object.keys(payload).length === 0) {
    throw new AppError_default(400, "At least one field is required to update");
  }
  const event = await eventRepository.updateEvent(payload, String(eventId));
  return event.rows[0];
};
var deleteEvent2 = async (id, user) => {
  const eventId = validateEventId(id);
  const existingEvent = await eventRepository.getSingleEvent(String(eventId));
  if (!existingEvent) {
    throw new AppError_default(404, "Event not found!");
  }
  if (user.role !== "organizer") {
    throw new AppError_default(403, "Only organizers can update events");
  }
  if (Number(existingEvent.organizer_id) !== Number(user.id)) {
    throw new AppError_default(403, "You are not authorized to update this event");
  }
  const deleteEvent4 = await eventRepository.deleteEvent(String(eventId));
  return deleteEvent4;
};
var eventService = {
  getAllEvent,
  createEvent: createEvent2,
  getSingleEvent: getSingleEvent2,
  updateEvent: updateEvent2,
  deleteEvent: deleteEvent2
};

// src/modules/event/event.controller.ts
var getAllEvent2 = async (req, res, next) => {
  try {
    const search = req.query.search;
    const events = await eventService.getAllEvent(search);
    sendResponse_default(res, {
      statusCode: 200,
      success: true,
      message: "Events retrieved successfully",
      data: events
    });
  } catch (error) {
    next(error);
  }
};
var createEvent3 = async (req, res, next) => {
  try {
    const event = await eventService.createEvent(req);
    sendResponse_default(res, {
      statusCode: 201,
      success: true,
      message: "Event created successfully",
      data: event
    });
  } catch (error) {
    next(error);
  }
};
var getSingleEvent3 = async (req, res, next) => {
  try {
    const { id } = req.params;
    const event = await eventService.getSingleEvent(id);
    sendResponse_default(res, {
      statusCode: 200,
      success: true,
      message: "Event retrieved successfully",
      data: event
    });
  } catch (error) {
    next(error);
  }
};
var updateEvent3 = async (req, res, next) => {
  try {
    const { id } = req.params;
    const event = await eventService.updateEvent(
      id,
      req.body,
      req.user
    );
    sendResponse_default(res, {
      statusCode: 200,
      success: true,
      message: "Event updated successfully",
      data: event
    });
  } catch (error) {
    next(error);
  }
};
var deleteEvent3 = async (req, res, next) => {
  try {
    const { id } = req.params;
    const event = await eventService.deleteEvent(
      id,
      req.user
    );
    if (event.rowCount === 0) {
      throw new Error("Sorry event not found!");
    }
    sendResponse_default(res, {
      statusCode: 200,
      success: true,
      message: "Event deleted successfully",
      data: null
    });
  } catch (error) {
    next(error);
  }
};
var eventController = {
  getAllEvent: getAllEvent2,
  createEvent: createEvent3,
  getSingleEvent: getSingleEvent3,
  updateEvent: updateEvent3,
  deleteEvent: deleteEvent3
};

// src/middleware/auth.ts
import jwt2 from "jsonwebtoken";
var auth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader) {
      throw new AppError_default(401, "Unauthorized: Token is required");
    }
    const token = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : authHeader;
    if (!token) {
      throw new AppError_default(401, "Unauthorized: Token is required");
    }
    let decode;
    try {
      decode = jwt2.verify(token, env_default.jwt_secret);
    } catch (error) {
      throw new AppError_default(401, "Invalid or expired token");
    }
    if (typeof decode !== "object" || decode === null || typeof decode.id !== "number" || !["attendee", "organizer"].includes(decode.role)) {
      throw new AppError_default(401, "Invalid token payload");
    }
    const user = await pool.query(`SELECT * FROM users WHERE id=$1`, [
      decode.id
    ]);
    if (user.rowCount === 0) {
      throw new AppError_default(401, "Unauthorized access!");
    }
    req.user = decode;
    next();
  } catch (error) {
    next(error);
  }
};
var auth_default = auth;

// src/modules/event/event.route.ts
var router2 = Router2();
router2.get("/", eventController.getAllEvent);
router2.post("/", auth_default, eventController.createEvent);
router2.patch("/:id", auth_default, eventController.updateEvent);
router2.get("/:id", eventController.getSingleEvent);
router2.delete("/:id", auth_default, eventController.deleteEvent);
var eventRouter = router2;

// src/modules/booking/bookings.route.ts
import { Router as Router3 } from "express";

// src/modules/booking/bookings.repository.ts
var getClient = async () => {
  return await pool.connect();
};
var findEventById = async (client, eventId) => {
  const result = await client.query(`SELECT * FROM events WHERE id = $1`, [
    eventId
  ]);
  return result.rows[0];
};
var updateAvailableSeats = async (client, eventId, ticketsBooked) => {
  const result = await client.query(
    `UPDATE events
         SET available_seats = available_seats - $1
         WHERE id = $2`,
    [ticketsBooked, eventId]
  );
  return result.rows[0];
};
var createBooking = async (client, bookingData) => {
  const { event_id, attendee_id, tickets_booked, total_price } = bookingData;
  const result = await client.query(
    `INSERT INTO bookings
        (event_id, attendee_id, tickets_booked, total_price, status)
        VALUES ($1, $2, $3, $4, $5)
        RETURNING *`,
    [event_id, attendee_id, tickets_booked, total_price, "confirmed"]
  );
  return result.rows[0];
};
var getUserBookings = async (userId) => {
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
    [userId]
  );
  return result.rows;
};
var findBookingById = async (client, bookingId) => {
  const result = await client.query(
    `SELECT * FROM bookings
         WHERE id = $1`,
    [bookingId]
  );
  return result.rows[0];
};
var updateBookingStatus = async (client, bookingId) => {
  const result = await client.query(
    `UPDATE bookings
         SET status = 'cancelled',
             updated_at = NOW()
         WHERE id = $1
         RETURNING *`,
    [bookingId]
  );
  return result.rows[0];
};
var restoreAvailableSeats = async (client, eventId, ticketsBooked) => {
  const result = await client.query(
    `UPDATE events
         SET available_seats = available_seats + $1,
             updated_at = NOW()
         WHERE id = $2
         RETURNING available_seats`,
    [ticketsBooked, eventId]
  );
  return result.rows[0];
};
var bookingRepository = {
  getClient,
  findEventById,
  updateAvailableSeats,
  createBooking,
  getUserBookings,
  findBookingById,
  updateBookingStatus,
  restoreAvailableSeats
};

// src/modules/booking/bookings.service.ts
var createBooking2 = async (userId, bookingData) => {
  const { event_id, tickets_booked } = bookingData;
  const errors = [];
  if (!Number.isInteger(event_id) || event_id <= 0) {
    errors.push({
      field: "event_id",
      message: "Event ID must be a positive integer"
    });
  }
  if (!Number.isInteger(tickets_booked) || tickets_booked <= 0) {
    errors.push({
      field: "tickets_booked",
      message: "Tickets booked must be a positive integer"
    });
  }
  if (errors.length > 0) {
    throw new AppError_default(400, "Validation Error", errors);
  }
  const client = await bookingRepository.getClient();
  try {
    await client.query("BEGIN");
    const event = await bookingRepository.findEventById(
      client,
      String(event_id)
    );
    if (!event) {
      throw new AppError_default(404, "Event not found");
    }
    if (event.organizer_id === userId) {
      throw new AppError_default(403, "Organizers cannot book their own events");
    }
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError_default(400, "Event has already passed");
    }
    if (event.available_seats < tickets_booked) {
      throw new AppError_default(400, "Sold Out / Insufficient seats");
    }
    const total_price = Number(event.price) * Number(tickets_booked);
    await bookingRepository.updateAvailableSeats(
      client,
      String(event_id),
      String(tickets_booked)
    );
    const booking = await bookingRepository.createBooking(client, {
      event_id: String(event_id),
      attendee_id: userId,
      tickets_booked: String(tickets_booked),
      total_price
    });
    await client.query("COMMIT");
    return booking;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var getUserBookings2 = async (userId) => {
  const result = await bookingRepository.getUserBookings(userId);
  return result;
};
var cancelBooking = async (userId, bookingId) => {
  if (!Number.isInteger(bookingId) || bookingId <= 0) {
    throw new AppError_default(400, "Invalid booking ID");
  }
  const client = await bookingRepository.getClient();
  try {
    await client.query("BEGIN");
    const booking = await bookingRepository.findBookingById(
      client,
      bookingId
    );
    if (!booking) {
      throw new AppError_default(404, "Booking not found");
    }
    if (Number(booking.attendee_id) !== Number(userId)) {
      throw new AppError_default(
        403,
        "You are not authorized to cancel this booking"
      );
    }
    if (booking.status === "cancelled") {
      throw new AppError_default(409, "Booking is already cancelled");
    }
    const event = await bookingRepository.findEventById(
      client,
      booking.event_id
    );
    if (!event) {
      throw new AppError_default(404, "Event not found");
    }
    if (new Date(event.date).getTime() <= Date.now()) {
      throw new AppError_default(
        400,
        "Cannot cancel booking after the event has started"
      );
    }
    const updatedBooking = await bookingRepository.updateBookingStatus(
      client,
      bookingId
    );
    await bookingRepository.restoreAvailableSeats(
      client,
      booking.event_id,
      booking.tickets_booked
    );
    await client.query("COMMIT");
    return updatedBooking;
  } catch (error) {
    await client.query("ROLLBACK");
    throw error;
  } finally {
    client.release();
  }
};
var bookingService = {
  createBooking: createBooking2,
  getUserBookings: getUserBookings2,
  cancelBooking
};

// src/modules/booking/bookings.controller.ts
var createBooking3 = async (req, res, next) => {
  try {
    const { event_id, tickets_booked } = req.body;
    const userId = req.user.id;
    const booking = await bookingService.createBooking(userId, {
      event_id,
      tickets_booked
    });
    sendResponse_default(res, {
      statusCode: 201,
      success: true,
      message: "Tickets booked successfully",
      data: booking
    });
  } catch (error) {
    next(error);
  }
};
var getAllBooking = async (req, res, next) => {
  try {
    const userId = req.user.id;
    const booking = await bookingService.getUserBookings(userId);
    sendResponse_default(res, {
      statusCode: 200,
      success: true,
      message: "Tickets booked successfully",
      data: booking
    });
  } catch (error) {
    next(error);
  }
};
var cancelBooking2 = async (req, res, next) => {
  try {
    const bookingId = Number(req.params.id);
    const userId = req.user.id;
    const booking = await bookingService.cancelBooking(userId, bookingId);
    sendResponse_default(res, {
      statusCode: 200,
      success: true,
      message: "Booking cancelled successfully",
      data: booking
    });
  } catch (error) {
    next(error);
  }
};
var bookingContoller = {
  createBooking: createBooking3,
  getAllBooking,
  cancelBooking: cancelBooking2
};

// src/modules/booking/bookings.route.ts
var router3 = Router3();
router3.get("/", auth_default, bookingContoller.getAllBooking);
router3.post("/", auth_default, bookingContoller.createBooking);
router3.patch("/:id/cancel", auth_default, bookingContoller.cancelBooking);
var bookingRouter = router3;

// src/middleware/globalErrorHandler.ts
var globalErrorHandler = (err, req, res, next) => {
  if (err instanceof AppError_default) {
    res.status(err.statusCode).json({
      success: false,
      message: err.message,
      ...err.errors && { errors: err.errors }
    });
    return;
  }
  res.status(500).json({
    success: false,
    message: "Internal Server Error"
  });
};
var globalErrorHandler_default = globalErrorHandler;

// src/app.ts
var app = express();
app.use(express.json());
app.use("/api/v1/auth", authRouter);
app.use("/api/v1/events", eventRouter);
app.use("/api/v1/bookings", bookingRouter);
app.get("/", (req, res) => {
  res.status(200).json({
    success: true,
    message: "This is root route"
  });
});
app.use(globalErrorHandler_default);
var app_default = app;

// src/server.ts
var main = () => {
  app_default.listen(env_default.port, () => {
    initDB();
    console.log(`App listening on port ${env_default.port}`);
  });
};
main();
//# sourceMappingURL=server.js.map