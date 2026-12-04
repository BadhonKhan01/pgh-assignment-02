import { Router } from "express";
import auth from "../../middleware/auth";
import { bookingContoller } from "./bookings.controller";

const router = Router();

router.get("/", auth, bookingContoller.getAllBooking);
router.post("/", auth, bookingContoller.createBooking);
router.patch("/:id/cancel", auth, bookingContoller.cancelBooking);

export const bookingRouter = router;
