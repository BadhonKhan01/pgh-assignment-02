import { Router } from "express";
import { eventController } from "./event.controller";
import auth from "../../middleware/auth";

const router = Router();

router.get("/", eventController.getAllEvent);
router.post("/", auth, eventController.createEvent);
router.patch("/:id", auth, eventController.updateEvent);
router.get("/:id", eventController.getSingleEvent);
router.delete("/:id", auth, eventController.deleteEvent);

export const eventRouter = router;
