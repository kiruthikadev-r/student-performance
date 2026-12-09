// Shared toJSON transform: rename _id -> id, drop __v (and password/bank-
// style secrets via an optional extra hide list). Applied via
// schema.plugin(toJSONPlugin) instead of repeating the same transform in
// every model file.
module.exports = function toJSONPlugin(schema, options = {}) {
  const hide = options.hide || [];
  schema.set("toJSON", {
    transform(doc, ret) {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      for (const field of hide) delete ret[field];
      return ret;
    },
  });
};
