# Forgia del GM

Strumenti per il Game Master di Daggerheart: archivio di avversari, ambienti, NPC e incontri, Tracker di combattimento,
equipaggiamento, carte di dominio, personaggi e riferimento rapido.
Server locale Node.js + Express che salva tutto in file JSON, e frontend Vue 3.

## Avvio

| Sistema       | Comando                                     |
| ------------- | ------------------------------------------- |
| Windows       | doppio click su `start.bat`                 |
| Linux / macOS | `./start.sh`                                |
| Manuale       | `npm install`, `npm run build`, `npm start` |

Gli script usano Node 18+ se c'è, altrimenti scaricano una copia portatile in `.node/`. Il sito è su <http://localhost:8080>
(`PORT` e `HOST` si cambiano da variabile d'ambiente; `HOST=0.0.0.0` lo apre anche ad altri dispositivi della rete).

## Comandi

| Comando         | Cosa fa                                                                |
| --------------- | ---------------------------------------------------------------------- |
| `npm start`     | avvia il server e serve `public/`                                      |
| `npm run build` | costruisce il frontend in `public/`                                    |
| `npm run dev`   | frontend con hot reload su :5173 (serve il server su :8080 per le API) |
| `npm test`      | test di dominio, componenti e integrazione                             |

## Dati

Ogni tipo di dato ha il suo file in `data/`:

| File                                                           | Contenuto                                                      |
| -------------------------------------------------------------- | -------------------------------------------------------------- |
| `avversari.json`, `ambienti.json`, `npc.json`, `incontri.json` | le schede dell'archivio, una per tipo                          |
| `equipaggiamento.json`, `carte-di-dominio.json`                | gruppi di oggetti e di carte                                   |
| `personaggi.json`                                              | schede dei personaggi giocanti                                 |
| `stato.json`                                                   | Paura, listino e note del Riferimento, cartelle, gruppi dei PG |

## Struttura

```
server.js                      avvio del server
src/                           backend (Express)
  config.js                    porte, cartelle, tipo di scheda -> file JSON
  routes/                      /api/schede, /api/collezioni, /api/stato
  repositories/                lettura e scrittura di schede, collezioni, stato
  storage/                     file JSON atomici con blocco per file
  validation.js                controlli su ciò che arriva dal client
frontend/src/                  frontend (Vue 3 + Pinia + Vue Router, indirizzi con #/)
  domain/                      regole e dati, JavaScript puro senza Vue: costanti, dadi, bilanciamento,
                               markdown, regole del Tracker, backup, equipaggiamento, domini, personaggi
  stores/                      stato dell'app (Pinia): schede, campagna, editor, incontro, tracker, archivio...
  api/ lib/ services/          client del server, localStorage, file, backup
  composables/                 azioni sulle schede, stato aperto/chiuso dei gruppi
  views/                       una vista per pagina (Archivio, Editor, Incontro, Tracker, Compendio)
  components/                  componenti: carte, form, finestre (sheets), archivio, tracker, compendio
  router/                      sezioni di navigazione e rotte
frontend/tests/                finto server in memoria e helper dei test
legacy/                        la versione precedente in JavaScript puro, servita su /legacy
```

Il livello `domain/` non importa Vue né Pinia: le funzioni ricevono le dipendenze come argomenti
(per esempio `toMarkdown(card, cards)`), quindi si provano da sole.

## Test

- `domain/*.test.js`: confrontano ogni funzione con l'implementazione originale in `legacy/app.js` su centinaia di
  schede generate a caso (con gli stessi numeri casuali per i dadi). Servono a garantire che il port non abbia cambiato
  nessun risultato: non cancellare `legacy/` finché li vuoi.
- `views/*.test.js`, `App.test.js`: i flussi dell'interfaccia con un finto server in memoria.
- `integration.test.js`: l'interfaccia contro il server Express vero, controllando i file JSON scritti.

## Autori

Il mio amico **Michele Centonze** ha avuto l'idea e creato il sito vero e proprio tramite Claude, il mio lavoro è stato quello di creare un backend e dei file json come db, oltre ad un refactor del sito per rendere il codice più leggibile ed in generale migliorarne la qualità. 

Anche per questo lavoro mi sono appoggiato molto a Claude.