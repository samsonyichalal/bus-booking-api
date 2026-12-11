import type { RequestHandler } from "express";
import * as z from "zod";

type ValidationSchema = {
  body? : z.ZodType;
  params?: z.ZodType;
};

export const validate = ({body, params}: ValidationSchema): RequestHandler => {
  return (req, _res, next) => {
      if(body) {
        req.body = body.parse(req.body);
      }

      if(params) {
        req.params = params.parse(req.params) as typeof req.params;
      }

      next();
  };
};