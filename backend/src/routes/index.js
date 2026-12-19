const express = require('express');

const {
  resilientRequestRoutes,
} = require('./resilientRequestRoutes');

const {
  mockApiRoutes,
} = require('./mockApiRoutes');

const router = express.Router();

router.get('/health', (req, res) => {
  return res.status(200).json({
    success: true,
    message: 'API resilience service is healthy.',
    requestId: req.id,
  });
});

router.use('/resilient-request', resilientRequestRoutes);
router.use('/mock', mockApiRoutes);

module.exports = { apiRoutes: router };