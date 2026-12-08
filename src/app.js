'use strict';
/**
 * Builds the Express application: middleware, static files, API routes and error handling.
 * It does not start listening (see server.js), which keeps it easy to test.
 */
const fs = require('fs');
const path = require('path');
const express = require('express');
const { PUBLIC_DIR, LEGACY_DIR, JSON_BODY_LIMIT } = require('./config');
const cardsRouter = require('./routes/cards');
const collectionsRouter = require('./routes/collections');
const stateRouter = require('./routes/state');
const { errorHandler } = require('./middleware/errorHandler');

/** @returns {import('express').Express} */
function createApp() {
  const app = express();

  app.use(express.json({ limit: JSON_BODY_LIMIT }));

  // Before the Vue frontend has been built (`npm run build`) there is no public/index.html:
  // send people to the previous frontend instead of showing a 404.
  app.get('/', (req, res, next) => {
    if (fs.existsSync(path.join(PUBLIC_DIR, 'index.html'))) return next();
    res.redirect('/legacy/');
  });

  app.use('/legacy', express.static(LEGACY_DIR));
  app.use(express.static(PUBLIC_DIR));

  app.use('/api/schede', cardsRouter);
  app.use('/api/collezioni', collectionsRouter);
  app.use('/api/stato', stateRouter);

  // Must stay last, so that it receives the errors of everything above.
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
