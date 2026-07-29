const { badRequest } = require('../utils/response');

/**
 * Zod schema validation middleware factory.
 * Validates req.body against the provided Zod schema.
 *
 * @param {import('zod').ZodSchema} schema - Zod schema to validate against
 * @returns {Function} Express middleware
 *
 * Usage:
 *   router.post('/contacts', validate(createContactSchema), controller.create);
 */
function validate(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);

    if (!result.success) {
      const errors = result.error.errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
      }));
      return badRequest(res, 'Validation failed', errors);
    }

    // Replace body with parsed/transformed data
    req.body = result.data;
    next();
  };
}

/**
 * Validate query parameters.
 * @param {import('zod').ZodSchema} schema
 */
function validateQuery(schema) {
  return (req, res, next) => {
    const result = schema.safeParse(req.query);

    if (!result.success) {
      const errors = result.error.errors.map((e) => ({
        field: e.path.join('.'),
        message: e.message,
      }));
      return badRequest(res, 'Invalid query parameters', errors);
    }

    req.query = result.data;
    next();
  };
}

module.exports = { validate, validateQuery };
