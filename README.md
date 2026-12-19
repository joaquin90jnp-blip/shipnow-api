# ShipNow API

API REST para gestión de productos y usuarios con operaciones CRUD completas, validación de datos y manejo de errores estandarizado.

## Requisitos

- Node.js >= 18
- MongoDB

## Instalación

```bash
npm install
cp .env.example .env
# Editar .env con valores reales, por ejemplo:
# MONGODB_URI=mongodb://localhost:27017/shipnow
```

> **Nota:** Las dependencias no se instalan automáticamente; ejecuta `npm install` tras clonar. El archivo `.env` no se commitea (ver `.gitignore`).

## Variables de entorno

| Variable      | Requerida | Valores permitidos                          | Comportamiento si falta o es inválida                                                                 |
|---------------|-----------|---------------------------------------------|--------------------------------------------------------------------------------------------------------|
| `PORT`        | Sí        | Entero 1–65535                              | Arranque bloqueado con error descriptivo                                                               |
| `MONGODB_URI` | Sí        | Esquema `mongodb://` o `mongodb+srv://`     | Arranque bloqueado con error descriptivo (no expone la URI en el mensaje)                              |
| `NODE_ENV`    | Sí        | `development`, `test`, `production`         | Arranque bloqueado con error descriptivo                                                               |

La validación ocurre en `src/config/env.config.js` al importar el módulo; el servidor no inicia si hay errores.

## Scripts

| Comando         | Descripción                                                                 |
|-----------------|-----------------------------------------------------------------------------|
| `npm start`     | Inicia el servidor (conecta a MongoDB y escucha en `PORT`)                  |
| `npm run dev`   | Inicia con `--watch` para recarga automática en desarrollo                  |
| `npm test`      | Ejecuta la suite de pruebas con `node:test` (sin dependencias externas)     |

## Estructura del proyecto (src/)

```
src/
├── config/
│   ├── index.js          # Reexporta config validada
│   ├── env.config.js     # Único lector de process.env/dotenv; valida PORT/MONGODB_URI/NODE_ENV
│   └── database.js       # connectDatabase(uri) -> mongoose.connect()
├── constants/
│   └── index.js          # PRODUCT_STATUS, ROLES, HTTP_STATUS, ERROR_CODES, ERROR_MESSAGES, EMAIL_PATTERN (Object.freeze)
├── controllers/
│   ├── productController.js
│   └── userController.js
├── middlewares/
│   └── errorHandler.js   # notFoundHandler + errorHandler (mapea errores a {error:{code,message}})
├── models/
│   ├── Product.js        # Schema Mongoose: name, description, price, stock, status (enum OUT_OF_STOCK/AVAILABLE, default OUT_OF_STOCK)
│   └── User.js           # Schema Mongoose: name, email (unique), role (enum ADMIN/USER, default USER)
├── repositories/
│   ├── productRepository.js  # CRUD + findAll/findById con proyección pública, sort createdAt desc, lean; factory inyectable
│   └── userRepository.js     # CRUD + findByEmail; factory inyectable
├── routes/
│   ├── productRoutes.js      # GET/POST /api/products, GET/PATCH/DELETE /api/products/:id
│   └── userRoutes.js         # GET/POST /api/users, GET/PATCH/DELETE /api/users/:id
├── services/
│   ├── productService.js     # Reglas: validaciones, deriva status (stock>0 -> AVAILABLE), ignora status/unknown en input
│   └── userService.js        # Reglas: validaciones, unicidad email, role default USER, normaliza email/name
├── utils/
│   └── httpError.js          # HttpError(statusCode, code, message)
├── app.js                # Factory createApp({productRoutes, userRoutes}) componible para tests
└── server.js             # Punto de entrada: conecta BD y app.listen(PORT)
```

## Por qué separar Service y Repository

| Capa             | Responsabilidad                                                                 | Qué NO hace                                                        |
|------------------|---------------------------------------------------------------------------------|--------------------------------------------------------------------|
| **Service**      | Reglas de validación de entrada, derivación de `status` (stock → AVAILABLE/OUT_OF_STOCK), roles/default (`USER`), unicidad de email (create/update), normalización (trim, lowercase email) | No hace consultas Mongoose; no conoce esquemas ni proyecciones    |
| **Repository**   | Consultas Mongoose centralizadas: proyecciones públicas (`name,description,price,stock,status,createdAt,updatedAt` / `name,email,role,createdAt,updatedAt`), orden por `createdAt` descendente, `lean()`, `findByEmail` solo `_id`; escrituras con `runValidators` | No contiene cálculos de negocio, permisos ni lógica de validación |
| **Controller**   | Adapta req/res, delega en Service y propaga errores con next al middleware; no valida ni accede a datos | El errorHandler centraliza la traducción HTTP de errores a {error:{code,message}} |

Esta separación permite testear Services con repositorios falsos (fakes) y Repositories con modelos falsos, sin MongoDB real.

## Endpoints

### Products (`/api/products`)

| Método | Ruta                 | Descripción                                                                 |
|--------|----------------------|-----------------------------------------------------------------------------|
| GET    | `/`                  | Lista productos (proyección pública, orden `createdAt` desc)                |
| GET    | `/:id`               | Obtiene producto por ID (400 si ID inválido, 404 si no existe)              |
| POST   | `/`                  | Crea producto: `name` (req string), `description` (opt string), `price` (req number >=0), `stock` (req int >=0). `status` se deriva: `AVAILABLE` si `stock>0`, `OUT_OF_STOCK` si `stock=0`. Ignora `status` y campos desconocidos en el body. |
| PATCH  | `/:id`               | Actualiza parcial: `name`, `description`, `price`, `stock` (validaciones igual que create). Si `stock` presente, recalcula `status`. Ignora `status`/unknown. 400 si sin campos actualizables. 404 si no existe. |
| DELETE | `/:id`               | Elimina producto (404 si no existe)                                         |

### Users (`/api/users`)

| Método | Ruta                 | Descripción                                                                 |
|--------|----------------------|-----------------------------------------------------------------------------|
| GET    | `/`                  | Lista usuarios (proyección pública, orden `createdAt` desc)                 |
| GET    | `/:id`               | Obtiene usuario por ID (400 ID inválido, 404 no existe)                     |
| POST   | `/`                  | Crea usuario: `name` (req string), `email` (req string único, formato simple), `role` (opt enum `ADMIN`/`USER`, default `USER`). Normaliza `name` (trim) y `email` (trim+lowercase). 409 si email ya existe. |
| PATCH  | `/:id`               | Actualiza parcial: `name`, `email`, `role` (validaciones igual que create). Si `email` presente, verifica unicidad (permite mismo email en mismo ID). Ignora unknown. 400 si sin campos actualizables. 404 no existe. 409 email en otro usuario. |
| DELETE | `/:id`               | Elimina usuario (404 si no existe)                                          |

> **Fuera de alcance:** Autenticación/autorización, contraseñas, paginación, frontend, despliegue, rate limiting, CORS, helmet, soft delete, auditoría.

## Ejemplos de uso (curl)

```bash
# Crear producto
curl -X POST http://localhost:3000/api/products \
  -H "Content-Type: application/json" \
  -d '{"name":"Cámara","description":"Digital","price":9999,"stock":5}'

# Crear usuario
curl -X POST http://localhost:3000/api/users \
  -H "Content-Type: application/json" \
  -d '{"name":"Ana","email":"ana@example.com"}'

# Actualizar stock de producto (recalcula status)
curl -X PATCH http://localhost:3000/api/products/<ID> \
  -H "Content-Type: application/json" \
  -d '{"stock":0}'
```

> Son ejemplos de petición; las respuestas exactas dependen del estado de la base de datos.

## Formato de errores

Todas las respuestas de error siguen el formato:

```json
{ "error": { "code": "CODIGO", "message": "Descripción en español" } }
```

| Código HTTP | `code`          | Cuándo ocurre                                                            |
|-------------|-----------------|--------------------------------------------------------------------------|
| 400         | `VALIDATION_ERROR`   | Body no objeto, campos requeridos faltantes, tipos inválidos, email malformado, role fuera de enum, description=null, price NaN/Infinity, stock no entero/negativo |
| 400         | `INVALID_ID`         | ID de MongoDB con formato inválido (CastError)                           |
| 400         | `INVALID_JSON`       | JSON malformado en body (SyntaxError del body-parser)                    |
| 404         | `NOT_FOUND`          | Recurso no existe (producto/usuario) o ruta desconocida                  |
| 409         | `CONFLICT`           | Email duplicado (create o update a email de otro usuario)                |
| 500         | `INTERNAL_ERROR`     | Error no controlado (mensaje genérico, no filtra detalles internos)      |

## Pruebas

```bash
npm test
```

- Runner: `node:test` (sin dependencias externas: ni Jest, Vitest, Supertest, etc.)
- Repositories/Services: tests unitarios con fakes inyectados en factories (`createProductRepository`, `createProductService`, etc.)
- Integración HTTP: `createApp` con routers falsos, servidor en puerto efímero (`listen(0)`), peticiones con `fetch` nativo
- Server tests: spawn del script `src/server.js` con variables de entorno controladas; verifican que falle **antes de escuchar** si falta `MONGODB_URI` o la conexión falla
- Cobertura: validaciones, derivación de status, unicidad email, mapeo de errores (CastError, ValidationError, duplicate key, SyntaxError, unknown)