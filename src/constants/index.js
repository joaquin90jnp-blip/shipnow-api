export const PRODUCT_STATUS = Object.freeze({
  AVAILABLE: 'AVAILABLE',
  OUT_OF_STOCK: 'OUT_OF_STOCK',
  DISCONTINUED: 'DISCONTINUED',
});

export const USER_ROLES = Object.freeze({
  ADMIN: 'ADMIN',
  USER: 'USER',
});

export const HTTP_STATUS = Object.freeze({
  OK: 200,
  CREATED: 201,
  NO_CONTENT: 204,
  BAD_REQUEST: 400,
  NOT_FOUND: 404,
  INTERNAL_SERVER_ERROR: 500,
});

export const ERROR_MESSAGES = Object.freeze({
  PRODUCT_NOT_FOUND: 'Producto no encontrado',
  USER_NOT_FOUND: 'Usuario no encontrado',
  EMAIL_ALREADY_REGISTERED: 'El email ya está registrado',
  NAME_REQUIRED: 'El nombre es obligatorio',
  DESCRIPTION_REQUIRED: 'La descripción es obligatoria',
  PRICE_INVALID: 'El precio debe ser mayor o igual a 0',
  STOCK_INVALID: 'El stock debe ser mayor o igual a 0',
  EMAIL_REQUIRED: 'El email es obligatorio',
  PASSWORD_REQUIRED: 'La contraseña es obligatoria',
  INVALID_ROLE: 'Rol inválido',
  INVALID_ID: 'Identificador inválido',
  ROUTE_NOT_FOUND: 'Ruta no encontrada',
  INTERNAL_ERROR: 'Error interno del servidor',
});