/**
 * The only error type thrown intentionally by the application.
 * Controllers/services throw it; the central error handler maps it to a response.
 */
export class ApiError extends Error {
  constructor(status, message, errors = undefined) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors; // optional array of field-level messages
  }
}

export const badRequest = (message, errors) => new ApiError(400, message, errors);
export const unauthorized = (message = 'Not authenticated') => new ApiError(401, message);
export const notFound = (message = 'Resource not found') => new ApiError(404, message);
export const conflict = (message) => new ApiError(409, message);
export const tooManyRequests = (message) => new ApiError(429, message);
export const badGateway = (message) => new ApiError(502, message);
