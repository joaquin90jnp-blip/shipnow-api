# ShipNow API

API REST para gestión de productos y usuarios con arquitectura por capas.

## Instalación y ejecución local

```bash
# Clonar repositorio
git clone <url>
cd shipnow-api

# Instalar dependencias
npm install

# Configurar variables de entorno
cp .env.example .env
# Editar .env con valores reales (MONGODB_URI, PORT, NODE_ENV)

# Ejecutar en desarrollo
npm run dev

# Ejecutar tests
npm test
```

> Los tests de integración (modelos, repositorios, servicios y conexión) requieren
> una instancia de MongoDB accesible en `MONGODB_URI`. Los tests unitarios
> (configuración, constantes, controllers, rutas y app) corren sin base de datos.

## Estructura del proyecto

```
src/
├── config/         # Configuración de entorno y BD
│   ├── env.config.js   # Validación de variables con Zod
│   └── db.js           # Conexión a MongoDB
├── constants/      # Constantes de dominio congeladas
│   └── index.js        # PRODUCT_STATUS, USER_ROLES, HTTP_STATUS, ERROR_MESSAGES
├── errors/         # Errores tipados de la aplicación
│   └── AppError.js     # Error con statusCode para mapear HTTP
├── utils/          # Utilidades puras
│   ├── password.js     # Hash y verificación con scrypt
│   ├── validation.js   # Validación de ObjectId
│   └── errorResponse.js # Respuesta HTTP de error centralizada
├── controllers/    # Capa HTTP (req/res)
├── services/       # Lógica de negocio
├── repositories/   # Acceso a datos (Mongoose)
├── models/         # Esquemas Mongoose
├── routes/         # Definición de rutas Express
├── app.js          # Factory de Express app
└── server.js       # Punto de entrada
```

## Decisiones de arquitectura

### Separación Service vs Repository

- **Repository**: Único responsable de hablar con MongoDB/Mongoose. Encapsula queries, proyecciones por defecto (`-__v`), y operaciones CRUD puras. No conoce reglas de negocio.
- **Service**: Contiene toda la lógica de negocio: validaciones, cálculo de estados (ej. stock <= 0 → OUT_OF_STOCK), permisos, orquestación de múltiples repositorios. El Controller delega en el Service.

Esto permite:
- Testear lógica de negocio sin base de datos (mocking Repository)
- Cambiar la capa de datos sin tocar lógica de negocio
- Reutilizar lógica de negocio en otros contextos (jobs, CLI, GraphQL)

### Constantes congeladas

`Object.freeze` en `src/constants/index.js` evita strings mágicos y permite IDE autocomplete. Cualquier intento de mutación lanza error en strict mode.

### Configuración validada al arranque

`src/config/env.config.js` usa Zod para validar `PORT`, `MONGODB_URI`, `NODE_ENV`. Si falta alguna, la app termina con mensaje claro antes de intentar conectar a BD. Es el único módulo que lee `process.env`; el resto del código recibe la configuración ya validada.

### Manejo de errores y status HTTP

Los Services lanzan `AppError(mensaje, statusCode)` (`src/errors/AppError.js`) cuando una regla de negocio falla (validación → 400, recurso inexistente → 404, ObjectId inválido → 400). Los Controllers solo leen `error.statusCode` y responden; no interpretan el texto del mensaje ni conocen detalles de persistencia. Los códigos y mensajes viven en `HTTP_STATUS` y `ERROR_MESSAGES` dentro de `src/constants/index.js`. Los errores 500 se responden con un mensaje genérico para no filtrar detalles internos.

### Contraseñas

`src/utils/password.js` hashea con `scrypt` de `node:crypto` (sin dependencias externas) usando salt aleatorio por contraseña. La API recibe `password` al crear/actualizar un usuario y persiste únicamente `passwordHash`; el modelo lo excluye de las respuestas (`select: false` + `toJSON`).

> Autenticación y autorización quedan fuera del alcance del Módulo 1: todavía no hay login ni restricción de quién puede cambiar roles o borrar usuarios.

## Endpoints

### Products
- `GET /products` — Lista productos (solo AVAILABLE por defecto; `?includeUnavailable=true` para todos)
- `GET /products/:id` — Obtiene producto por ID
- `POST /products` — Crea producto
- `PUT /products/:id` — Actualiza producto
- `DELETE /products/:id` — Elimina producto

### Users
- `GET /users` — Lista usuarios
- `GET /users/:id` — Obtiene usuario por ID
- `POST /users` — Crea usuario
- `PUT /users/:id` — Actualiza usuario
- `DELETE /users/:id` — Elimina usuario

Ejemplo de creación de usuario:

```json
{
  "name": "Ana",
  "email": "ana@example.com",
  "password": "secreto123",
  "role": "USER"
}
```

`password` nunca se devuelve ni se almacena en texto plano; `role` es opcional y por defecto es `USER`.