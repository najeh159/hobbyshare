import { ApiError } from '../utils/ApiError.js';

export function notFound(req, res, next) {
  next(new ApiError(404, 'Route not found.'));
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  let status = err.status || 500;
  let message = err.message || 'Something went wrong.';
  let errors = err.errors;

  if (err.name === 'CastError') {
    status = 400;
    message = 'That identifier is not valid.';
  }

  if (err.name === 'ValidationError') {
    status = 400;
    message = 'Please check the submitted fields.';
    errors = Object.values(err.errors).map((e) => ({ path: e.path, message: e.message }));
  }

  if (err.code === 11000) {
    status = 409;
    message = err.keyPattern?.email
      ? 'An account with this email already exists.'
      : 'This record already exists.';
  }

  if (err.name === 'MulterError') {
    status = 400;
    if (err.code === 'LIMIT_FILE_SIZE') message = 'Each photo must be 5 MB or smaller.';
    else if (err.code === 'LIMIT_FILE_COUNT') message = 'You can upload up to 6 photos at once.';
    else message = 'The image upload failed. Please try again.';
  }

  if (status >= 500) {
    console.error('[error]', err);
    if (!err.status) message = 'Something went wrong on our side. Please try again.';
  }

  res.status(status).json({ message, ...(errors ? { errors } : {}) });
}
