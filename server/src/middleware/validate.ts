import type { Request, Response, NextFunction } from "express";
import type { ZodTypeAny } from "zod";

type ValidationSchemas = {
  body?: ZodTypeAny;
  params?: ZodTypeAny;
  query?: ZodTypeAny;
};

export function validate(schemas: ValidationSchemas = {}) {
  return (req: Request, res: Response, next: NextFunction): void => {
    for (const [key, schema] of Object.entries(schemas) as Array<[keyof ValidationSchemas, ZodTypeAny | undefined]>) {
      if (!schema) {
        continue;
      }

      const result = schema.safeParse(req[key]);

      if (!result.success) {
        res.status(400).json({
          error: "Validation error",
          details: result.error.issues.map((issue) => ({
            path: issue.path.join("."),
            message: issue.message,
          })),
        });
        return;
      }

      (req as Request & Record<string, unknown>)[key] = result.data;
    }

    next();
  };
}
