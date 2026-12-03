'use strict';
/**
 * Routes for the collections saved whole (see COLLECTION_FILES in config.js), mounted at /api/collezioni:
 * `equip` and `domini` (groups of the Equipaggiamento and Carte di dominio tabs) and `personaggi` (player characters).
 *
 *   GET    /api/collezioni/:collection        every object of a collection
 *   PUT    /api/collezioni/:collection/:id    create or update an object (saved whole)
 *   DELETE /api/collezioni/:collection/:id    delete an object
 */
const express = require('express');
const collections = require('../repositories/collectionRepository');
const { parseCollectionName, parseCollectionRef, parseCollectionBody } = require('../validation');
const { asyncHandler } = require('../middleware/asyncHandler');

const router = express.Router();

router.get('/:collection', asyncHandler(async (req, res) => {
  const collection = parseCollectionName(req.params.collection);
  res.json(await collections.list(collection));
}));

router.put('/:collection/:id', asyncHandler(async (req, res) => {
  const { collection, id } = parseCollectionRef(req.params);
  const data = parseCollectionBody(req.body);
  res.json(await collections.save(collection, id, data));
}));

router.delete('/:collection/:id', asyncHandler(async (req, res) => {
  const { collection, id } = parseCollectionRef(req.params);
  await collections.remove(collection, id);
  res.json({ ok: true });
}));

module.exports = router;
