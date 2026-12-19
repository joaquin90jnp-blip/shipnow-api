# Especificación ShipNow API

## QUÉ

API REST para gestión de productos y usuarios con operaciones CRUD completas, validación de datos y manejo de errores estandarizado.

## POR QUÉ

Proveer una base sólida y mantenible para un sistema de envíos que necesita gestionar catálogo de productos y cuentas de usuario, con separación clara de responsabilidades y pruebas automatizadas.

## REQUISITOS (EARS)

### Configuración y arranque

- **RF-001**: CUANDO la aplicación inicia, EL SISTEMA DEBE validar que existan las variables de entorno `PORT`, `MONGODB_URI` y `NODE_ENV`.
- **RF-002**: SI falta alguna variable requerida, EL SISTEMA DEBE bloquear el arranque y mostrar un error descriptivo indicando qué variable falta.
- **RF-003**: CUANDO todas las variables están presentes y son válidas, EL SISTEMA DEBE conectar a MongoDB y arrancar el servidor HTTP en el puerto configurado.
- **RF-003a**: SI `PORT` no es un entero entre 1 y 65535, EL SISTEMA DEBE bloquear el arranque con error descriptivo.
- **RF-003b**: SI `NODE_ENV` no es uno de `development`, `test` o `production`, EL SISTEMA DEBE bloquear el arranque con error descriptivo.
- **RF-003c**: SI `MONGODB_URI` no tiene esquema `mongodb://` o `mongodb+srv://`, EL SISTEMA DEBE bloquear el arranque con error descriptivo.

### Productos

- **RF-004**: EL SISTEMA DEBE permitir crear un producto con campos: `name` (string, requerido), `description` (string), `price` (number, requerido, >= 0), `stock` (integer, requerido, >= 0).
- **RF-005**: EL SISTEMA DEBE calcular y almacenar automáticamente el campo `status` derivado: `AVAILABLE` si `stock > 0`, `OUT_OF_STOCK` si `stock = 0`. El valor por defecto en persistencia es `OUT_OF_STOCK`.
- **RF-006**: EL SISTEMA DEBE permitir listar todos los productos con proyección básica.
- **RF-007**: EL SISTEMA DEBE permitir obtener un producto por ID.
- **RF-008**: EL SISTEMA DEBE permitir actualizar un producto (campos parciales permitidos, recalcular `status` si cambia `stock`).
- **RF-009**: EL SISTEMA DEBE permitir eliminar un producto por ID.
- **RF-010**: SI se proporciona un ID de producto con formato inválido, EL SISTEMA DEBE responder 400 Bad Request.
- **RF-011**: SI un producto no existe, EL SISTEMA DEBE responder 404 Not Found.

### Usuarios

- **RF-012**: EL SISTEMA DEBE permitir crear un usuario con campos: `name` (string, requerido), `email` (string, email válido, requerido, único), `role` (enum: `ADMIN`, `USER`, default: `USER`).
- **RF-013**: EL SISTEMA DEBE permitir listar todos los usuarios con proyección básica.
- **RF-014**: EL SISTEMA DEBE permitir obtener un usuario por ID.
- **RF-015**: EL SISTEMA DEBE permitir actualizar un usuario (campos parciales permitidos, email único si se cambia).
- **RF-016**: EL SISTEMA DEBE permitir eliminar un usuario por ID.
- **RF-017**: SI se proporciona un ID de usuario con formato inválido, EL SISTEMA DEBE responder 400 Bad Request.
- **RF-018**: SI un usuario no existe, EL SISTEMA DEBE responder 404 Not Found.
- **RF-019**: SI se intenta crear o actualizar un usuario con un email ya existente, EL SISTEMA DEBE responder 409 Conflict.

### Arquitectura

- **RF-020**: EL SISTEMA DEBE separar la lógica en capas: Controller (HTTP), Service (reglas de negocio), Repository (acceso a datos).
- **RF-021**: LOS REPOSITORIOS DEBEN usar proyecciones, orden por defecto y `lean()` para rendimiento.
- **RF-022**: LOS SERVICIOS DEBEN exponer factories inyectables para facilitar pruebas unitarias.
- **RF-023**: LA APP DEBE ser componible para permitir pruebas HTTP sin MongoDB externo.

### Validación y seguridad

- **RF-024**: EL SISTEMA NO DEBE incluir secretos reales en `.env.example`.
- **RF-025**: EL SISTEMA DEBE tener pruebas automatizadas que cubran los requisitos funcionales.

## FUERA DE ALCANCE

- Autenticación y autorización (JWT, sesiones, middleware de roles)
- Hashing/encriptación de contraseñas
- Paginación, filtrado avanzado, búsqueda
- Frontend o interfaz de usuario
- Despliegue, Docker, CI/CD, logs estructurados, métricas
- Rate limiting, CORS, helmet u otras capas de seguridad HTTP
- Soft delete, auditoría, historial de cambios