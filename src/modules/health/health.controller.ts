import type { Request, Response, NextFunction } from "express";

export const getHealth = async (req: Request, res: Response, next: NextFunction): Promise<void> => {
    res.json({
        status: "ok"
    });
}
