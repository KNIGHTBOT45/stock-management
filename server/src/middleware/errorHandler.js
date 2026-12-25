import { config } from '../config/env.js';

export function notFoundHandler(req, res) {
  res.status(404).json({
    error: `Route not found: ${req.method} ${req.originalUrl}`,
  });
}

export function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal server error.';
  let details = err.details || undefined;

  // Mongoose duplicate key error
  if (err.code === 11000) {
    statusCode = 409;
    const field = Object.keys(err.keyPattern || {})[0] || 'field';
    const value = err.keyValue?.[field];
    message = `Duplicate value for ${field}${value ? ` (${value})` : ''}. Please use a unique value.`;
  }

  // Mongoose validation or cast error
  if (err.name === 'ValidationError') {
    statusCode = 400;
    const first = Object.values(err.errors || {})[0];
    message = first?.message || 'Validation failed.';
  } else if (err.name === 'CastError') {
    statusCode = 400;
    message = `Invalid ${err.path || 'identifier'} format.`;
  }

  if (statusCode >= 500) {
    console.error(
      JSON.stringify({
        level: 'error',
        method: req.method,
        path: req.originalUrl,
        message: err.message,
        stack: config.isProduction ? undefined : err.stack,
      })
    );
    if (config.isProduction) {
      message = 'Internal server error.';
    }
  }

  res.status(statusCode).json({
    error: message,
    ...(details ? { details } : {}),
  });
}
