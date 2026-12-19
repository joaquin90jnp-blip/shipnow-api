export const PRODUCT_STATUS = Object.freeze({
  AVAILABLE: 'AVAILABLE',
  OUT_OF_STOCK: 'OUT_OF_STOCK',
});

export const ROLES = Object.freeze({
  ADMIN: 'ADMIN',
  USER: 'USER',
});

export const HTTP_STATUS = Object.freeze({
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  NOT_FOUND: 404,
  CONFLICT: 409,
  INTERNAL_SERVER_ERROR: 500,
});

export const ERROR_CODES = Object.freeze({
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  INVALID_ID: 'INVALID_ID',
  INVALID_JSON: 'INVALID_JSON',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
});

export const ERROR_MESSAGES = Object.freeze({
  BODY_MUST_BE_OBJECT: 'El cuerpo de la petición debe ser un objeto',
  NAME_REQUIRED: 'El nombre es requerido y no puede estar vacío',
  NAME_EMPTY: 'El nombre no puede estar vacío',
  PRICE_INVALID: 'El precio debe ser un número finito mayor o igual a 0',
  STOCK_INVALID: 'El stock debe ser un entero mayor o igual a 0',
  DESCRIPTION_INVALID: 'La descripción debe ser una cadena de texto',
  NO_UPDATABLE_FIELDS: 'Debe proporcionar al menos un campo actualizable',
  PRODUCT_NOT_FOUND: 'Producto no encontrado',
  EMAIL_REQUIRED_INVALID: 'El email es requerido y debe tener formato válido',
  EMAIL_INVALID: 'El email debe tener formato válido',
  ROLE_INVALID: 'El rol debe ser USER o ADMIN',
  USER_NOT_FOUND: 'Usuario no encontrado',
  EMAIL_ALREADY_REGISTERED: 'El email ya está registrado',
  EMAIL_TAKEN_BY_OTHER: 'El email ya está registrado por otro usuario',
  RESOURCE_NOT_FOUND: 'Recurso no encontrado',
  INTERNAL_ERROR: 'Error interno del servidor',
  INVALID_ID: 'ID inválido',
  VALIDATION_ERROR: 'Error de validación',
  DUPLICATE_RESOURCE: 'Recurso duplicado',
  INVALID_JSON: 'JSON malformado',
});

export const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
