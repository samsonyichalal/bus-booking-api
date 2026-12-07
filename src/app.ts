import express from "express";
import { router } from "./modules/health/health.routes.js";

const app = express();

app.use(express.json());

app.use("/health", router);

export { app };