require('./utils/bigint');
const express = require('express');
const helmet = require('helmet');
const cors = require('cors');
const cookieParser = require('cookie-parser');
const morgan = require('morgan');
const rateLimit = require('express-rate-limit');
const config = require('./config');
const { notFound, errorHandler } = require('./middleware/error');

const app = express();
app.set('trust proxy', 1);
app.use(helmet());
app.use(cors({ origin: config.clientUrl, credentials: true }));
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());
if (config.env !== 'test') app.use(morgan('tiny'));

app.use('/api', rateLimit({ windowMs: 60 * 1000, limit: 400, standardHeaders: true, legacyHeaders: false }));
const strict = rateLimit({ windowMs: 15 * 60 * 1000, limit: 30, standardHeaders: true, legacyHeaders: false, message: { message: 'Too many attempts. Try again later.' } });
app.use('/api/auth/login', strict);
app.use('/api/auth/forgot-password', strict);
app.use('/api/auth/reset-password', strict);

app.use('/api', require('./routes'));
app.use(notFound);
app.use(errorHandler);

module.exports = app;
