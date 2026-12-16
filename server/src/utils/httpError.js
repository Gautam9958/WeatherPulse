export class HttpError extends Error {
  constructor(status, message) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
  }
}

// Keep the helper export available for any code that imports it.
export function httpError(status, message) {
  return new HttpError(status, message);
}
