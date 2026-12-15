/** Validate req.body (or req.query) against a Zod schema; replaces body with the parsed (stripped) value */
export const validate = (schema, source = 'body') => (req, _res, next) => {
  try {
    const parsed = schema.parse(req[source]);
    req[source] = parsed;
    next();
  } catch (err) {
    next(err);
  }
};
