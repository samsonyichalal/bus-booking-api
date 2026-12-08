import express from "express";
import { router } from "./modules/health/health.routes.js";
import { errorHandler } from "./middleware/error-handler.js"

const app = express();

app.use(express.json());

app.use("/health", router);

// midlewares
app.use(errorHandler);

export { app };