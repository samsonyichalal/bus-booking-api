import type { Request, Response, NextFunction } from "express";
import { prisma } from "../../db/prisma.js";

export const getHealth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {

    try {
        res.json({
            status: "ok"
        });
    } catch(error){
        console.error("express health check failed:", error);

        res.status(503).json({
            status: "error",
        });
    }
}

export const getHealthDb = async (req: Request, res:Response, next:NextFunction): Promise<void> => {

    try{
       await prisma.$queryRaw`SELECT 1`;

        res.json({
            status: "ok",
            database: "up",
        }); 
    } catch(error) {
        console.error("Database health check failed:", error);

        res.status(503).json({
            status: "error",
            database: "down",
        });
    }
};