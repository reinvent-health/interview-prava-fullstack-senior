import type { Request, Response, NextFunction } from "express";

export function validate() {
  return (req: Request, res: Response, next: NextFunction): void => {
    next();
  };
}
