import { Router } from "express";
import { getHealth, getHealthDb } from "./health.controller.js";

const router = Router();

router.get("/", getHealth);
router.get("/db", getHealthDb);

export { router };