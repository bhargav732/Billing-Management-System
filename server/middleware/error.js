export const asyncHandler = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);

export const notFound = (req, res) => res.status(404).json({ message: `Route not found: ${req.originalUrl}` });

export const errorHandler = (err, req, res, next) => {
  let status = err.status || 500;
  let message = err.message || 'Server error';

  if (err.name === 'ValidationError') {
    status = 400;
    message = Object.values(err.errors).map((e) => e.message).join(', ');
  } else if (err.code === 11000) {
    status = 400;
    message = `Duplicate value for ${Object.keys(err.keyValue).join(', ')}`;
  } else if (err.name === 'CastError') {
    status = 400;
    message = 'Invalid ID or value';
  }
  if (status === 500) console.error(err);
  res.status(status).json({ message });
};

export const httpError = (status, message) => Object.assign(new Error(message), { status });
