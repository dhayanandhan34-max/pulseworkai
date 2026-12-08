// An error that carries an HTTP status code, e.g. new HttpError(404, "Task not found.")
export default class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.status = status;
  }
}
