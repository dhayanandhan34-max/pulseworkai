// Cleans every incoming request BEFORE it reaches a controller.
//  1. Removes keys that start with "$" or contain "." (stops MongoDB operator injection,
//     e.g. { "email": { "$gt": "" } } becomes { "email": {} } and then fails validation).
//  2. Removes HTML tags from text (stops script injection / stored XSS).
//  3. Removes null bytes.
// Password fields are left exactly as typed, because passwords may contain < or >.
const KEEP_AS_TYPED = new Set(["password", "currentPassword", "newPassword"]);

function clean(value, key) {
  if (Array.isArray(value)) return value.map((v) => clean(v, key));
  if (value && typeof value === "object") {
    const out = {};
    for (const [k, v] of Object.entries(value)) {
      if (k.startsWith("$") || k.includes(".")) continue;
      out[k] = clean(v, k);
    }
    return out;
  }
  if (typeof value === "string") {
    const noNull = value.replace(/\0/g, "");
    return KEEP_AS_TYPED.has(key) ? noNull : noNull.replace(/<[^>]*>/g, "").replace(/[<>]/g, "");
  }
  return value;
}

export default function sanitize(req, _res, next) {
  if (req.body) req.body = clean(req.body);
  if (req.query) req.query = clean(req.query);
  if (req.params) req.params = clean(req.params);
  next();
}
