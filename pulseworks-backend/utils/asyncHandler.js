// Lets controllers use async/await. Any error goes to the central error handler.
export default (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
