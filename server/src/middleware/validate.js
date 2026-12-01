import { z } from 'zod';
import { badRequest } from '../utils/ApiError.js';
import { LANGUAGES } from '../models/Project.js';

const objectId = z
  .string()
  .regex(/^[0-9a-fA-F]{24}$/, 'must be a valid id');

const password = z
  .string()
  .min(8, 'password must be at least 8 characters')
  .max(100, 'password must be at most 100 characters');

export const registerSchema = {
  body: z.object({
    name: z.string().trim().min(1, 'name is required').max(80),
    email: z.string().trim().email('valid email is required').max(200),
    password,
  }),
};

export const loginSchema = {
  body: z.object({
    email: z.string().trim().email('valid email is required').max(200),
    password: z.string().min(1, 'password is required').max(100),
  }),
};

export const projectCreateSchema = {
  body: z.object({
    name: z.string().trim().min(1, 'name is required').max(80),
    description: z.string().trim().max(500).optional().default(''),
    defaultLanguage: z.enum(LANGUAGES).optional().default('javascript'),
  }),
};

export const projectUpdateSchema = {
  params: z.object({ id: objectId }),
  body: z
    .object({
      name: z.string().trim().min(1).max(80).optional(),
      description: z.string().trim().max(500).optional(),
      defaultLanguage: z.enum(LANGUAGES).optional(),
    })
    .refine((data) => Object.keys(data).length > 0, { message: 'nothing to update' }),
};

export const idParamSchema = {
  params: z.object({ id: objectId }),
};

export const reviewCreateSchema = {
  body: z.object({
    projectId: objectId,
    language: z.enum(LANGUAGES),
    code: z
      .string()
      .min(1, 'code is required')
      .max(Number(process.env.MAX_CODE_LENGTH ?? 20000), 'code exceeds the maximum length'),
  }),
};

export const reviewListQuerySchema = {
  query: z.object({
    projectId: objectId.optional(),
    page: z.coerce.number().int().min(1).optional().default(1),
    limit: z.coerce.number().int().min(1).max(50).optional().default(10),
  }),
};

/**
 * Factory middleware: validates req.body / req.params / req.query against the
 * provided zod schemas. Parsed (coerced/defaulted) values replace the originals.
 */
export function validate(schemas) {
  return (req, res, next) => {
    try {
      for (const key of ['params', 'query', 'body']) {
        const schema = schemas[key];
        if (!schema) continue;
        const result = schema.safeParse(req[key]);
        if (!result.success) {
          const errors = result.error.issues.map((issue) => {
            const path = [key, ...issue.path].join('.');
            return `${path}: ${issue.message}`;
          });
          throw badRequest('Validation failed', errors);
        }
        req[key] = result.data;
      }
      next();
    } catch (error) {
      next(error);
    }
  };
}
