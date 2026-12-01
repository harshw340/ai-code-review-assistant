import { ApiError } from '../utils/ApiError.js';

/** 404 for unknown API routes. */
export function notFoundHandler(req, res) {
  res.status(404).json({ success: false, message: 'Route not found' });
}

/**
 * Central error middleware. Maps known error types to their status codes and
 * the uniform error shape: { success, message, errors? }.
 */
export function errorHandler(error, req, res, next) {
  let status = error instanceof ApiError ? error.status : 500;
  let message = error.message || 'Something went wrong';
  let errors = error.errors;

  // Mongoose duplicate key (e.g. registering an existing email)
  if (error.code === 11000) {
    status = 409;
    message = 'Email already registered';
    errors = undefined;
  }

  // Mongoose schema validation
  if (error.name === 'ValidationError' && status === 500) {
    status = 400;
    message = 'Validation failed';
    errors = Object.values(error.errors ?? {}).map((e) => e.message);
  }

  if (status >= 500) {
    // Log unexpected errors; never leak internals to the client.
    console.error(`[error] ${req.method} ${req.originalUrl}`, error);
    message = error instanceof ApiError ? message : 'Unexpected server error';
    errors = error instanceof ApiError ? errors : undefined;
  }

  if (res.headersSent) return next(error);

  res.status(status).json({
    success: false,
    message,
    ...(errors ? { errors } : {}),
  });
}
