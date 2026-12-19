const express = require('express');

const resilientRequestController = require(
  '../controllers/resilientRequestController',
);

const {
  validateBody,
} = require('../middleware/validateBody');

const {
  resilientRequestSchema,
} = require(
  '../validations/resilientRequestValidation',
);

const router = express.Router();

router.post(
  '/',
  validateBody(resilientRequestSchema),
  resilientRequestController.execute,
);

module.exports = {
  resilientRequestRoutes: router,
};