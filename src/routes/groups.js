'use strict';
/**
 * Routes for the groups of the Equipaggiamento (`equip`) and Carte di dominio (`domini`) tabs,
 * mounted at /api/gruppi.
 *
 *   GET    /api/gruppi/:collection        all the groups of a collection
 *   PUT    /api/gruppi/:collection/:id    create or update a group (saved whole, with its items or cards)
 *   DELETE /api/gruppi/:collection/:id    delete a group
 */
const express = require('express');
const groups = require('../repositories/groupRepository');
const { parseGroupCollection, parseGroupRef, parseGroupBody } = require('../validation');
const { asyncHandler } = require('../middleware/asyncHandler');

const router = express.Router();

router.get('/:collection', asyncHandler(async (req, res) => {
  const collection = parseGroupCollection(req.params.collection);
  res.json(await groups.list(collection));
}));

router.put('/:collection/:id', asyncHandler(async (req, res) => {
  const { collection, id } = parseGroupRef(req.params);
  const data = parseGroupBody(req.body);
  res.json(await groups.save(collection, id, data));
}));

router.delete('/:collection/:id', asyncHandler(async (req, res) => {
  const { collection, id } = parseGroupRef(req.params);
  await groups.remove(collection, id);
  res.json({ ok: true });
}));

module.exports = router;
