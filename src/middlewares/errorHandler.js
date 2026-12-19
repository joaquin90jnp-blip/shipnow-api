import { HTTP_STATUS, ERROR_CODES, ERROR_MESSAGES } from '../constants/index.js';
import { HttpError } from '../utils/httpError.js';

export function notFoundHandler(req, res, next) {
  next(new HttpError(HTTP_STATUS.NOT_FOUND, ERROR_CODES.NOT_FOUND, ERROR_MESSAGES.RESOURCE_NOT_FOUND));
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  let statusCode = HTTP_STATUS.INTERNAL_SERVER_ERROR;
  let code = ERROR_CODES.INTERNAL_ERROR;
  let message = ERROR_MESSAGES.INTERNAL_ERROR;

  if (error instanceof HttpError) {
    statusCode = error.statusCode;
    code = error.code;
    message = error.message;
  } else if (error.name === 'CastError') {
    statusCode = HTTP_STATUS.BAD_REQUEST;
    code = ERROR_CODES.INVALID_ID;
    message = ERROR_MESSAGES.INVALID_ID;
  } else if (error.name === 'ValidationError') {
    statusCode = HTTP_STATUS.BAD_REQUEST;
    code = ERROR_CODES.VALIDATION_ERROR;
    message = ERROR_MESSAGES.VALIDATION_ERROR;
  } else if (error.code === 11000) {
    statusCode = HTTP_STATUS.CONFLICT;
    code = ERROR_CODES.CONFLICT;
    message = ERROR_MESSAGES.DUPLICATE_RESOURCE;
  } else if (error instanceof SyntaxError && 'status' in error && error.status === HTTP_STATUS.BAD_REQUEST && 'type' in error && error.type === 'entity.parse.failed') {
    statusCode = HTTP_STATUS.BAD_REQUEST;
    code = ERROR_CODES.INVALID_JSON;
    message = ERROR_MESSAGES.INVALID_JSON;
  }

  res.status(statusCode).json({
    error: {
      code,
      message,
    },
  });
}
