# PreEntrega

### Consigna y Estructura Obligatoria

Desarrollar una API REST con Node.js, Express y ESM (`"type": "module"`) que gestione los recursos `services` y `bookings` con persistencia física en archivos JSON (`services.json` y `bookings.json`) dentro de un repositorio público de GitHub.

```text
src/
├── config/
│   └── env.config.js
├── data/
│   ├── bookings.json
│   └── services.json
├── managers/
│   ├── BookingManager.js
│   └── ServiceManager.js
├── routes/
│   ├── bookings.router.js
│   └── services.router.js
├── app.js
└── server.js
package.json
.env.example
.gitignore
README.md

```

### Requerimientos Funcionales y Endpoints

1. **Recurso `services` (`ServiceManager.js` y `services.router.js`):**
* **Modelo de datos:** `{ id, name, description, duration, price, category, available }`.
* **`GET /api/services`:** Retorna todos los servicios almacenados (soporta filtrado por query params si se implementa en el router).
* **`GET /api/services/:sid`:** Retorna el servicio correspondiente al `id` (200 OK) o error controlado si no existe (404 Not Found).
* **`POST /api/services`:** Valida los campos obligatorios (`name`, `description`, `duration`, `price`, `category`, `available`), genera el `id` automáticamente en el servidor y persiste el nuevo registro (201 Created o 400 Bad Request).
* **`PUT /api/services/:sid`:** Actualiza las propiedades enviadas manteniendo intacto el `id` original (200 OK o 404 Not Found).
* **`DELETE /api/services/:sid`:** Elimina el servicio indicado por `id` y actualiza el archivo JSON (200 OK o 404 Not Found).


