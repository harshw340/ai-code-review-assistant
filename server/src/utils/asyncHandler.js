/**
 * Wraps an async route/controller so any thrown error reaches the central
 * error middleware instead of crashing the process.
 */
export const asyncHandler = (fn) => (req, res, next) =>
  Promise.resolve(fn(req, res, next)).catch(next);
