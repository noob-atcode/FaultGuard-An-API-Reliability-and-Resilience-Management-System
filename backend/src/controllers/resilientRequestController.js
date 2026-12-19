const resilientRequestService = require(
  '../services/resilientRequestService',
);

const execute = async (req, res) => {
  const result = await resilientRequestService.execute({
    request: req.body,
    requestId: req.id,
    logger: req.log,
  });

  return res.status(200).json(result);
};

module.exports = { execute };