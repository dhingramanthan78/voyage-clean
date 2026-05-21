export class HttpError extends Error {
  /**
   * @param {number} status
   * @param {string} message
   * @param {object} [details]
   */
  constructor(status, message, details) {
    super(message);
    this.name = 'HttpError';
    this.status = status;
    if (details) this.details = details;
  }
}

export function notFound(message = 'Not found') {
  return new HttpError(404, message);
}

export function badRequest(message = 'Bad request', details) {
  return new HttpError(400, message, details);
}

export function unauthorized(message = 'Unauthorized') {
  return new HttpError(401, message);
}

