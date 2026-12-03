'use strict';
/**
 * Forgia del GM — entry point.
 * Prepares the data folder and starts the HTTP server. The structure of the backend is:
 *
 *   server.js                      this file: startup
 *   src/config.js                  ports, folders, card kind -> JSON file mapping
 *   src/app.js                     Express setup (middleware, routes, errors)
 *   src/routes/                    HTTP layer: /api/schede, /api/collezioni and /api/stato
 *   src/validation.js              checks on everything received from the client
 *   src/repositories/              reading and writing of cards, collections and state
 *   src/storage/jsonFile.js        atomic JSON files with per-file locking
 *   src/storage/jsonCollection.js  list / upsert / remove on a JSON file that holds an array
 *   src/middleware/                async handler wrapper and error handler
 *   src/errors.js                  HttpError and badRequest
 */
const { PORT, HOST, DATA_DIR } = require('./src/config');
const { createApp } = require('./src/app');
const { ensureDataDir } = require('./src/storage/jsonFile');
const cards = require('./src/repositories/cardRepository');
const collections = require('./src/repositories/collectionRepository');

async function main() {
  await ensureDataDir();
  await cards.ensureFiles();
  await collections.ensureFiles();

  const server = createApp().listen(PORT, HOST, () => {
    console.log(`Forgia del GM: http://${HOST}:${PORT}`);
    console.log(`Dati salvati in: ${DATA_DIR}`);
  });

  server.on('error', (err) => {
    if (err.code === 'EADDRINUSE') {
      console.error(`La porta ${PORT} è già in uso. Chiudi l'altro programma oppure usa un'altra porta (es. PORT=3000).`);
    } else {
      console.error(err);
    }
    process.exit(1);
  });
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
