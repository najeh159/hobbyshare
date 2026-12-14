import { ApiError } from '../utils/ApiError.js';

export function notFound(req, res, next) {
  next(new ApiError(404, 'الطريق هذا ما موجودش.'));
}

export function errorHandler(err, req, res, next) {
  if (res.headersSent) return next(err);

  let status = err.status || 500;
  let message = err.message || 'صار مشكل.';
  let errors = err.errors;

  if (err.name === 'CastError') {
    status = 400;
    message = 'المعرّف هذا ما صحيحش.';
  }

  if (err.name === 'ValidationError') {
    status = 400;
    message = 'راجع الخانات اللي بعثت.';
    errors = Object.values(err.errors).map((e) => ({ path: e.path, message: e.message }));
  }

  if (err.code === 11000) {
    status = 409;
    message = err.keyPattern?.email
      ? 'فمّا حساب بالإيميل هذا للتوّ.'
      : 'السجل هذا موجود للتوّ.';
  }

  if (err.name === 'MulterError') {
    status = 400;
    if (err.code === 'LIMIT_FILE_SIZE') message = 'كل صورة لازم تكون 5 ميغا ولا أقل.';
    else if (err.code === 'LIMIT_FILE_COUNT') message = 'تنجم ترفع 6 تصاور كحد أقصى في المرة.';
    else message = 'رفع الصورة ما نجحش. عاود جرّب.';
  }

  if (status >= 500) {
    console.error('[error]', err);
    if (!err.status) message = 'صار مشكل من عندنا. عاود جرّب.';
  }

  res.status(status).json({ message, ...(errors ? { errors } : {}) });
}
