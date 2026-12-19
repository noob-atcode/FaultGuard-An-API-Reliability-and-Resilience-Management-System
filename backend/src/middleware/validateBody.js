const validateBody = (schema) => {
  return (req, res, next) => {
    const { error, value } = schema.validate(req.body, {
      abortEarly: false,
      allowUnknown: false,
      stripUnknown: false,
    });

    if (!error) {
      req.body = value;
      return next();
    }

    const errors = error.details.reduce((result, detail) => {
      const fieldName = detail.path[0] || 'request';

      if (!result[fieldName]) {
        result[fieldName] =
          detail.type === 'object.unknown'
            ? `${fieldName} is not allowed.`
            : detail.message;
      }

      return result;
    }, {});

    return res.status(422).json({
      success: false,
      message: 'Please correct the request parameters.',
      errors,
      requestId: req.id,
    });
  };
};

module.exports = { validateBody };