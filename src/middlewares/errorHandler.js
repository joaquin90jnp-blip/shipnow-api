import { HttpError } from '../utils/httpError.js';

export function notFoundHandler(req, res, next) {
  next(new HttpError(404, 'NOT_FOUND', 'Recurso no encontrado'));
}

export function errorHandler(error, req, res, next) {
  if (res.headersSent) {
    return next(error);
  }

  let statusCode = 500;
  let code = 'INTERNAL_ERROR';
  let message = 'Error interno del servidor';

  if (error instanceof HttpError) {
    statusCode = error.statusCode;
    code = error.code;
    message = error.message;
  } else if (error.name === 'CastError') {
    statusCode = 400;
    code = 'INVALID_ID';
    message = 'ID inválido';
  } else if (error.name === 'ValidationError') {
    statusCode = 400;
    code = 'VALIDATION_ERROR';
    message = 'Error de validación';
  } else if (error.code === 11000) {
    statusCode = 409;
    code = 'CONFLICT';
    message = 'Recurso duplicado';
  } else if (error instanceof SyntaxError && 'status' in error && error.status === 400 && 'type' in error && error.type === 'entity.parse.failed') {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'JSON malformado';
  }

  res.status(statusCode).json({
    error: {
      code,
      message,
    },
  });
}