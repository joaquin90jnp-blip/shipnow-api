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
  EMAIL_ALREADY_REGISTERED: 'Email already registered',
  NAME_REQUIRED: 'Name is required',
  DESCRIPTION_REQUIRED: 'Description is required',
  PRICE_INVALID: 'Price must be >= 0',
  STOCK_INVALID: 'Stock must be >= 0',
  EMAIL_REQUIRED: 'Email is required',
  PASSWORD_REQUIRED: 'Password is required',
  INVALID_ROLE: 'Invalid role',
  ROUTE_NOT_FOUND: 'Ruta no encontrada',
});