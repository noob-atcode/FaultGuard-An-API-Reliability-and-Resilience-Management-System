const express = require('express');

const mockApiController = require(
  '../controllers/mockApiController',
);

const router = express.Router();

router.post('/reset', mockApiController.reset);
router.all('/:scenario', mockApiController.execute);

module.exports = { mockApiRoutes: router };