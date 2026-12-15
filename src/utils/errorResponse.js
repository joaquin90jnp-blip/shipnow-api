import { HTTP_STATUS, ERROR_MESSAGES } from '../constants/index.js';

export function sendError(res, error) {
  const statusCode = error.statusCode ?? HTTP_STATUS.INTERNAL_SERVER_ERROR;
  const message = statusCode === HTTP_STATUS.INTERNAL_SERVER_ERROR
    ? ERROR_MESSAGES.INTERNAL_ERROR
    : error.message;
  res.status(statusCode).json({ error: message });
}