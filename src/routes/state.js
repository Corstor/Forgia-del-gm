'use strict';
/**
 * Routes for the shared state, mounted at /api/stato.
 *
 *   GET /api/stato   current state: { riferimento, paura }
 *   PUT /api/stato   partial update: send only `paura`, only `riferimento`, or both
 */
const express = require('express');
const state = require('../repositories/stateRepository');
const { parseStatePatch } = require('../validation');
const { asyncHandler } = require('../middleware/asyncHandler');

const router = express.Router();

router.get('/', asyncHandler(async (req, res) => {
  res.json(await state.get());
}));

router.put('/', asyncHandler(async (req, res) => {
  const patch = parseStatePatch(req.body);
  res.json(await state.patch(patch));
}));

module.exports = router;
