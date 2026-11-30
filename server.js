'use strict';
/**
 * Forgia del GM — server locale.
 * Serve la cartella public/ e salva ogni scheda in un file JSON per tipo:
 *   avversari.json, ambienti.json, npc.json, incontri.json
 * Più stato.json per il listino/note del Riferimento e per la Paura del GM.
 */
const express = require('express');
const fs = require('fs/promises');
const path = require('path');

const PORT = Number(process.env.PORT) || 8080;
const HOST = process.env.HOST || 'localhost'; // HOST=0.0.0.0 per aprirlo anche da tablet/altri PC in LAN
const DATA_DIR = path.join(__dirname, 'data');

/** Tipo di scheda -> file JSON che la contiene. */
const FILES = {
  adv: 'avversari.json',
  env: 'ambienti.json',
  npc: 'npc.json',
  enc: 'incontri.json',
};
const STATE_FILE = 'stato.json';
const ID_RE = /^[\w\-.~:@+]{1,120}$/;

/* ---------- accesso ai file ---------- */

/** Coda per file: le scritture vengono eseguite una alla volta, così due salvataggi ravvicinati non si sovrascrivono. */
const queues = new Map();
function locked(file, task) {
  const next = (queues.get(file) || Promise.resolve()).then(task);
  queues.set(file, next.catch(() => {}));
  return next;
}

/** Legge un file JSON. Se non esiste restituisce `fallback`; se è corrotto lancia un errore (non lo sovrascrive). */
async function readJson(file, fallback) {
  try {
    return JSON.parse(await fs.readFile(path.join(DATA_DIR, file), 'utf8'));
  } catch (err) {
    if (err.code === 'ENOENT') return fallback;
    throw new Error(`Impossibile leggere ${file}: ${err.message}`);
  }
}

/** Scrive in modo atomico: file temporaneo + rename. */
async function writeJson(file, data) {
  const target = path.join(DATA_DIR, file);
  const tmp = target + '.tmp';
  await fs.writeFile(tmp, JSON.stringify(data, null, 2), 'utf8');
  await fs.rename(tmp, target);
}

/* ---------- validazione ---------- */

const isObj = (v) => v && typeof v === 'object' && !Array.isArray(v);

function badRequest(msg) {
  return Object.assign(new Error(msg), { status: 400 });
}

/** Controlla kind e id presi dall'URL. Restituisce il nome del file. */
function fileFor(kind, id) {
  if (!Object.hasOwn(FILES, kind)) throw badRequest('Tipo di scheda non valido');
  if (!ID_RE.test(id)) throw badRequest('Identificativo non valido');
  return FILES[kind];
}

/* ---------- app ---------- */

const app = express();
app.use(express.json({ limit: '2mb' }));
app.use(express.static(path.join(__dirname, 'public')));

/** Tutte le schede (i quattro file uniti in un unico elenco). */
app.get('/api/schede', async (req, res, next) => {
  try {
    const lists = await Promise.all(Object.values(FILES).map((f) => readJson(f, [])));
    res.json(lists.flat());
  } catch (err) { next(err); }
});

/** Crea o aggiorna una scheda nel file del suo tipo. */
app.put('/api/schede/:kind/:id', async (req, res, next) => {
  try {
    const { kind, id } = req.params;
    const file = fileFor(kind, id);
    const body = req.body;
    if (!isObj(body) || typeof body.nome !== 'string') throw badRequest('Scheda non valida');
    const item = { ...body, kind, id };
    await locked(file, async () => {
      const list = await readJson(file, []);
      const i = list.findIndex((x) => x.id === id);
      if (i >= 0) list[i] = item; else list.push(item);
      await writeJson(file, list);
    });
    res.json(item);
  } catch (err) { next(err); }
});

/** Elimina una scheda dal file del suo tipo. */
app.delete('/api/schede/:kind/:id', async (req, res, next) => {
  try {
    const { kind, id } = req.params;
    const file = fileFor(kind, id);
    await locked(file, async () => {
      const list = await readJson(file, []);
      await writeJson(file, list.filter((x) => x.id !== id));
    });
    res.json({ ok: true });
  } catch (err) { next(err); }
});

/** Stato condiviso: { riferimento: {listino, note} | null, paura: number }. */
app.get('/api/stato', async (req, res, next) => {
  try {
    res.json(await readJson(STATE_FILE, { riferimento: null, paura: 0 }));
  } catch (err) { next(err); }
});

/** Aggiornamento parziale dello stato: si può inviare solo `paura`, solo `riferimento`, o entrambi. */
app.put('/api/stato', async (req, res, next) => {
  try {
    const b = req.body;
    if (!isObj(b)) throw badRequest('Stato non valido');
    const patch = {};
    if ('paura' in b) {
      if (typeof b.paura !== 'number' || !Number.isFinite(b.paura)) throw badRequest('Paura non valida');
      patch.paura = Math.max(0, Math.min(12, Math.round(b.paura)));
    }
    if ('riferimento' in b) {
      const r = b.riferimento;
      if (!isObj(r) || !Array.isArray(r.listino)) throw badRequest('Riferimento non valido');
      patch.riferimento = {
        listino: r.listino.map((x) => ({ v: String(x?.v ?? ''), p: String(x?.p ?? '') })),
        note: String(r.note ?? ''),
      };
    }
    const result = await locked(STATE_FILE, async () => {
      const state = { riferimento: null, paura: 0, ...(await readJson(STATE_FILE, {})), ...patch };
      await writeJson(STATE_FILE, state);
      return state;
    });
    res.json(result);
  } catch (err) { next(err); }
});

/** Gestione errori: risponde sempre in JSON. */
app.use((err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  if (status >= 500) console.error(err);
  res.status(status).json({ error: status >= 500 ? 'Errore del server' : err.message });
});

/* ---------- avvio ---------- */

(async () => {
  await fs.mkdir(DATA_DIR, { recursive: true });
  // Crea i file mancanti (vuoti) così si vedono subito nella cartella data/.
  for (const f of Object.values(FILES)) {
    if ((await readJson(f, null)) === null) await writeJson(f, []);
  }
  app.listen(PORT, HOST, () => console.log(`Forgia del GM: http://${HOST}:${PORT}`));
})();
