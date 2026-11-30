'use strict';
/**
 * Routes for the cards, mounted at /api/schede.
 *
 *   GET    /api/schede              all the cards of every kind
 *   PUT    /api/schede/:kind/:id    create or update a card (saved in the JSON file of its kind)
 *   DELETE /api/schede/:kind/:id    delete a card
 */
const express = require('express');
const cards = require('../repositories/cardRepository');
const { parseCardRef, parseCardBody } = require('../validation');
const { asyncHandler } = require('../middleware/asyncHandler');

const router = express.Router();

router.get('/', asyncHandler(async (req, res) => {
  res.json(await cards.listAll());
}));

router.put('/:kind/:id', asyncHandler(async (req, res) => {
  const { kind, id } = parseCardRef(req.params);
  const data = parseCardBody(req.body);
  res.json(await cards.save(kind, id, data));
}));

router.delete('/:kind/:id', asyncHandler(async (req, res) => {
  const { kind, id } = parseCardRef(req.params);
  await cards.remove(kind, id);
  res.json({ ok: true });
}));

module.exports = router;
