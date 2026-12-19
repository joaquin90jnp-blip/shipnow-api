import dotenv from 'dotenv';

dotenv.config();

const REQUIRED_VARS = ['PORT', 'MONGODB_URI', 'NODE_ENV'];
const VALID_NODE_ENVS = ['development', 'test', 'production'];

function validatePort(value) {
  const num = Number(value);
  if (!Number.isInteger(num) || num < 1 || num > 65535) {
    throw new Error('PORT debe ser un entero entre 1 y 65535');
  }
  return num;
}

function validateNodeEnv(value) {
  if (!VALID_NODE_ENVS.includes(value)) {
    throw new Error('NODE_ENV debe ser development, test o production');
  }
  return value;
}

function validateMongoUri(value) {
  if (!value.startsWith('mongodb://') && !value.startsWith('mongodb+srv://')) {
    throw new Error('MONGODB_URI debe comenzar por mongodb:// o mongodb+srv://');
  }
  return value;
}

function loadConfig() {
  const missing = [];
  const errors = [];

  for (const varName of REQUIRED_VARS) {
    const value = process.env[varName];
    if (value === undefined || value.trim() === '') {
      missing.push(varName);
    }
  }

  if (missing.length > 0) {
    throw new Error(`Faltan variables de entorno requeridas: ${missing.join(', ')}`);
  }

  let port;
  let mongodbUri;
  let nodeEnv;

  try {
    port = validatePort(process.env.PORT);
  } catch (e) {
    errors.push(e.message);
  }

  try {
    mongodbUri = validateMongoUri(process.env.MONGODB_URI);
  } catch (e) {
    errors.push(e.message);
  }

  try {
    nodeEnv = validateNodeEnv(process.env.NODE_ENV);
  } catch (e) {
    errors.push(e.message);
  }

  if (errors.length > 0) {
    throw new Error(errors.join('; '));
  }

  const config = Object.freeze({
    port,
    mongodbUri,
    nodeEnv,
  });

  return config;
}

export const config = loadConfig();