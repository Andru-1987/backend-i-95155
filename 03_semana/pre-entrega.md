# PreEntrega: API Inicial de Servicios y Reservas con FileSystem

### Consigna y Estructura Obligatoria

Desarrollar una API REST con Node.js, Express y ESM (`"type": "module"`) que gestione los recursos `services` y `bookings` con persistencia física en archivos JSON (`services.json` y `bookings.json`) dentro de un repositorio público de GitHub.

```bash
src/
├── config/
│   └── env.config.js
├── data/
│   ├── bookings.json
│   └── services.json
├── managers/
│   ├── BookingManager.js
│   └── ServiceManager.js
├── app.js
└── server.js
package.json
.env.example
.gitignore
README.md

```

---

### Recursos y Endpoints

#### 1. Recurso `services` (`/api/services`)

Cada servicio almacenado debe respetar la siguiente estructura:

* `id`: Generado automáticamente (no debe enviarse en el `req.body`).
* `name`: String.
* `description`: String.
* `duration`: Number (duración estimada).
* `price`: Number.
* `category`: String.
* `available`: Boolean.

| Método | Ruta | Descripción |
| --- | --- | --- |
| `GET` | `/api/services` | Devuelve todos los servicios registrados. |
| `GET` | `/api/services/:sid` | Devuelve un servicio específico según su `id`. |
| `POST` | `/api/services` | Crea un nuevo servicio validando todos los campos obligatorios. |
| `PUT` | `/api/services/:sid` | Actualiza los datos de un servicio existente (el `id` es inmutable). |
| `DELETE` | `/api/services/:sid` | Elimina un servicio por su `id`. |

#### 2. Recurso `bookings` (`/api/bookings`)

Cada reserva almacenada debe respetar la siguiente estructura:

* `id`: Generado automáticamente.
* `clientName`: String.
* `clientEmail`: String.
* `date`: String.
* `time`: String.
* `status`: String.
* `services`: Array de objetos con el formato `{ service: idDelServicio, quantity: 1 }`. Si se agrega un servicio ya existente en el array, se incrementa su propiedad `quantity`.

| Método | Ruta | Descripción |
| --- | --- | --- |
| `POST` | `/api/bookings` | Crea una nueva reserva (puede inicializarse con `services: []`). |
| `GET` | `/api/bookings/:bid` | Devuelve una reserva específica según su `id`. |
| `POST` | `/api/bookings/:bid/services/:sid` | Agrega un servicio a una reserva existente, validando que tanto la reserva (`:bid`) como el servicio (`:sid`) existan. |

---

### Capa de Persistencia (Managers)

La lógica de lectura y escritura en el sistema de archivos mediante `fs.promises` debe encapsularse en clases independientes:

* **`ServiceManager` (`services.json`)**:
* `getServices()`
* `getServiceById(sid)`
* `addService(serviceData)`
* `updateService(sid, updatedFields)`
* `deleteService(sid)`


* **`BookingManager` (`bookings.json`)**:
* `createBooking(bookingData)`
* `getBookingById(bid)`
* `addServiceToBooking(bid, sid)`

