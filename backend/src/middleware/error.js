const { ZodError } = require('zod');
const { HttpError } = require('../utils/errors');
const config = require('../config');

const notFound = (req, res) => res.status(404).json({ message: 'Route not found' });

// eslint-disable-next-line no-unused-vars
const errorHandler = (err, req, res, next) => {
  if (err instanceof ZodError) {
    return res.status(422).json({
      message: 'Validation failed',
      details: err.issues.map((i) => ({ field: i.path.join('.'), message: i.message })),
    });
  }
  if (err instanceof HttpError) return res.status(err.status).json({ message: err.message, details: err.details });
  if (err.code === 'P2002') return res.status(409).json({ message: 'A record with the same unique value already exists' });
  if (err.code === 'P2025') return res.status(404).json({ message: 'Record not found' });
  if (err.code === 'P2003') return res.status(409).json({ message: 'This record is referenced by other data' });
  console.error(err);
  res.status(500).json({ message: config.env === 'production' ? 'Internal server error' : err.message });
};
module.exports = { notFound, errorHandler };
