const { AppError } = require('../errors/AppError');

const notFound = (req, res, next) => {
  next(
    new AppError(
      'The requested endpoint does not exist.',
      404,
      { code: 'ENDPOINT_NOT_FOUND' },
    ),
  );
};

module.exports = { notFound };