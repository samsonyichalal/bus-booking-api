import express from "express";
import { router } from "./modules/health/health.routes.js";
import { errorHandler, notFoundHandler } from "./middleware/error-handler.js";
import { authRouter } from "./modules/auth/auth.routes.js";
import { stationsRouter } from "./modules/stations/stations.routes.js";
import { busesRouter } from "./modules/buses/buses.routes.js";

const app = express();

app.use(express.json());

app.use("/health", router);
app.use("/auth", authRouter);
app.use("/stations", stationsRouter);
app.use("/buses", busesRouter);

// midlewares
app.use(notFoundHandler);
app.use(errorHandler);

export { app };