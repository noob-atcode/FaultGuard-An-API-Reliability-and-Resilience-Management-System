const { randomUUID } = require('node:crypto');

const REQUEST_ID_PATTERN = /^[a-zA-Z0-9._-]{8,100}$/;

const requestId = (req, res, next) => {
  const providedRequestId = req.get('x-request-id');

  req.id =
    providedRequestId &&
    REQUEST_ID_PATTERN.test(providedRequestId)
      ? providedRequestId
      : randomUUID();

  res.setHeader('x-request-id', req.id);

  next();
};

module.exports = { requestId };