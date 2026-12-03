'use strict';
/**
 * Builds the Express application: middleware, static files, API routes and error handling.
 * It does not start listening (see server.js), which keeps it easy to test.
 */
const express = require('express');
const { PUBLIC_DIR, JSON_BODY_LIMIT } = require('./config');
const cardsRouter = require('./routes/cards');
const collectionsRouter = require('./routes/collections');
const stateRouter = require('./routes/state');
const { errorHandler } = require('./middleware/errorHandler');

/** @returns {import('express').Express} */
function createApp() {
  const app = express();

  app.use(express.json({ limit: JSON_BODY_LIMIT }));
  app.use(express.static(PUBLIC_DIR));

  app.use('/api/schede', cardsRouter);
  app.use('/api/collezioni', collectionsRouter);
  app.use('/api/stato', stateRouter);

  // Must stay last, so that it receives the errors of everything above.
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
