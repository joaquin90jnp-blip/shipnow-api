# Plan de implementación ShipNow API

## Tareas

### 1. Configuración centralizada y validación de entorno
**Hecho cuando:** Existe `src/config/env.config.js` que lee `process.env` y dotenv, valida y exporta `config` con `port`, `mongodbUri`, `nodeEnv`; `src/config/index.js` solo reexporta `config` desde `env.config.js`; arranque falla con mensaje claro si falta alguna variable o si valores son inválidos (PORT 1-65535, NODE_ENV en development/test/production, MONGODB_URI con esquema mongodb:// o mongodb+srv://); `src/config/env.config.js` tiene pruebas unitarias que cubren casos válidos, faltantes e inválidos.
**RF cubiertos:** RF-001, RF-002, RF-003, RF-003a, RF-003b, RF-003c, RF-024
**TDD:** Tests primero en rojo (config válida, falta PORT, falta MONGODB_URI, falta NODE_ENV, PORT inválido, NODE_ENV inválido, MONGODB_URI inválido), luego implementación.

### 2. Constantes, esquemas y modelos Mongoose
**Hecho cuando:** Existen `src/models/Product.js` y `src/models/User.js` con esquemas que definen campos, validaciones, índices únicos (email), enum de roles y campo `status` con enum `AVAILABLE`/`OUT_OF_STOCK` y default `OUT_OF_STOCK`; modelos exportados listos para usar; pruebas unitarias de esquemas (validaciones, defaults, enum de status, email único, email inválido).
**RF cubiertos:** RF-004, RF-005, RF-012
**TDD:** Tests primero en rojo (producto válido con status default OUT_OF_STOCK, price negativo falla, stock negativo falla, status fuera de enum falla; usuario válido, role default USER, email único, email inválido falla).

### 3. Product Repository y Service
**Hecho cuando:** `src/repositories/productRepository.js` con CRUD (create, findAll, findById, updateById, deleteById) usando proyección, lean, orden por `createdAt` descendente; `src/services/productService.js` con factory inyectable (`createProductService(repository)`) que expone misma API y deriva `status` en create/update (`AVAILABLE` si `stock > 0`, `OUT_OF_STOCK` si `stock = 0`); pruebas unitarias de repository (mock de modelo) y service (repo inyectado).
**RF cubiertos:** RF-004, RF-005, RF-006, RF-007, RF-008, RF-009, RF-021, RF-022
**TDD:** Tests primero en rojo.

### 4. Product Controller y Router
**Hecho cuando:** `src/controllers/productController.js` delega en service, mapea errores a códigos HTTP (400 ID inválido, 404 no encontrado); `src/routes/productRoutes.js` define REST endpoints (GET, POST, PATCH, DELETE) y exporta router; pruebas de integración HTTP (supertest-style con app componible) cubriendo CRUD y códigos de error.
**RF cubiertos:** RF-004, RF-005, RF-006, RF-007, RF-008, RF-009, RF-010, RF-011, RF-020, RF-023
**TDD:** Tests primero en rojo.

### 5. User Repository y Service
**Hecho cuando:** `src/repositories/userRepository.js` con CRUD (create, findAll, findById, updateById, deleteById) proyección/lean/orden; `src/services/userService.js` factory inyectable que valida email único en create/update (lanza error mapeable a 409); pruebas unitarias de repository y service.
**RF cubiertos:** RF-012, RF-013, RF-014, RF-015, RF-016, RF-017, RF-018, RF-019, RF-021, RF-022
**TDD:** Tests primero en rojo.

### 6. User Controller y Router
**Hecho cuando:** `src/controllers/userController.js` delega en service, mapea errores (400 ID inválido, 404 no encontrado, 409 email duplicado); `src/routes/userRoutes.js` define REST endpoints (GET, POST, PATCH, DELETE); pruebas de integración HTTP cubriendo CRUD y códigos de error.
**RF cubiertos:** RF-012–RF-019, RF-020, RF-023
**TDD:** Tests primero en rojo.

### 7. App componible, servidor y manejo global de errores
**Hecho cuando:** `src/app.js` crea Express, monta `/api/products` y `/api/users`, middleware JSON, error handler global que normaliza respuestas (`{ error: { code, message } }`); `src/server.js` importa config, conecta MongoDB y arranca HTTP escuchando en el puerto (siempre que se ejecute directamente, sin condición NODE_ENV); la app es probada importando `src/app.js` y una factory componible con routers/controladores inyectados; pruebas de montaje y error handling; tests de server verifican fallo antes de listen si falta MONGODB_URI o conexión falla.
**RF cubiertos:** RF-001, RF-002, RF-003, RF-003a, RF-003b, RF-003c, RF-020, RF-023
**TDD:** Tests primero en rojo.

### 8. README final y auditoría de cumplimiento
**Hecho cuando:** `README.md` actualizado con endpoints, ejemplos curl de peticiones y formato de respuesta de error, variables de entorno, scripts; lista de verificación que confirma cada RF de `docs/spec.md` cubierto por código y pruebas; auditoría de RF/código/tests verificable sin afirmar ejecución.
**RF cubiertos:** Todos (auditoría transversal)
**TDD:** No aplica (documentación).

## Decisiones de arquitectura

- **Rutas finas**: Controladores delgados, toda lógica en servicios.
- **Modelos solo schemas**: Sin métodos de instancia ni estáticos en modelos; toda query en repositorios; `status` de producto es campo persistido con enum/default, la derivación stock→status vive en Service.
- **Repositorios con proyecciones/orden/lean**: `select()`, `sort({ createdAt: -1 })`, `lean()` por defecto.
- **Servicios con factories inyectables**: `createProductService(repository)` permite pasar mock en tests.
- **App componible**: `src/app.js` exporta la app Express; `src/server.js` valida config, conecta Mongo y escucha cuando se ejecuta directamente; tests importan `src/app.js` con routers/controladores inyectados.
- **Configuración en dos archivos**: `src/config/env.config.js` único lector de `process.env`/dotenv y validador; `src/config/index.js` solo reexporta.

## Alternativas descartadas

- Lógica en controladores → acopla HTTP a negocio, dificulta tests.
- Repositorios "pasamanos" sin proyección/lean → sobrecarga de red y memoria.
- Dependencias externas de testing (Jest, Vitest, Supertest) → requisito explícito de `node:test` sin deps extra.
- Archivos de rutas gigantes → separados por recurso para escalabilidad.