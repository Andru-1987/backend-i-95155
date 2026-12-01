Módulo 3: Persistencia Inicial con FileSystem

# Contenido teorico de modulo -semana

El objetivo de esta semana es eliminar la "amnesia" de las aplicaciones backend, pasando de datos volátiles en memoria RAM a una persistencia física en disco mediante el módulo nativo FileSystem (`fs`) de Node.js y el formato JSON.

### 1. Persistencia en Memoria RAM vs. Persistencia Física en Disco

* **Qué es y por qué importa:** Guardar datos en memoria RAM (variables o arreglos en ejecución) implica que el estado vive únicamente mientras el proceso de Node.js esté activo; al cerrar la terminal o reiniciar el servidor, toda la información se destruye. La persistencia física escribe esa información en un medio de almacenamiento secundario no volátil, garantizando que entidades de negocio (servicios, productos, reservas) sobrevivan a los reinicios.
* **Trade-offs arquitectónicos:** La RAM ofrece acceso inmediato de baja latencia, pero es volátil y limitada. El disco duro garantiza durabilidad, pero introduce latencia de Entrada/Salida (I/O) mecánica o electrónica, exigiendo estrategias asíncronas para no degradar el rendimiento del servidor.



### 2. Lectura y Escritura Asíncrona No Bloqueante (`fs.promises`)

* **Cómo funciona internamente:** Las operaciones de disco son órdenes de magnitud más lentas que el procesamiento en CPU. Si se utilizan métodos síncronos (`readFileSync`, `writeFileSync`), el único hilo de ejecución de JavaScript (Event Loop) queda detenido esperando la respuesta del hardware, impidiendo que el servidor atienda a otros clientes concurrentes. Al utilizar la API basada en promesas (`fs.promises`) junto con `async/await`, Node.js delega la operación de I/O al *thread pool* de la librería interna `libuv`, liberando el Event Loop para seguir procesando peticiones HTTP en segundo plano.
* **Mecánica de codificación:** Al leer un archivo sin especificar codificación, el sistema devuelve un objeto `Buffer` (datos binarios crudos). Es obligatorio pasar el parámetro `'utf-8'` en `readFile` para recibir una cadena de texto procesable.



### 3. Serialización y Parseo de Datos en Formato JSON

* **Mecanismo de traducción:** JavaScript manipula estructuras en memoria (objetos y arreglos), mientras que el sistema de archivos almacena flujos de texto o bytes. El objeto global `JSON` actúa como puente entre ambos mundos:
* **Parseo (`JSON.parse`):** Transforma la cadena de texto leída desde el disco en una estructura nativa de JavaScript manipulable en memoria.
* **Serialización (`JSON.stringify`):** Convierte el arreglo u objeto actualizado de memoria nuevamente en una cadena de texto plana con formato JSON antes de escribirlo en disco. El uso de argumentos de formato (`null, 2`) estructura el texto con indentación legible para humanos.





### 4. Ciclo de Vida de la Persistencia y Resolución de Rutas Absolutas

* **Flujo estándar de actualización:** Dado que FileSystem no es un motor de base de datos con capacidad nativa para modificar un registro aislado en medio de un archivo de texto, toda mutación sigue un ciclo de cinco etapas:
1. **Lectura:** Traer el contenido completo del archivo a memoria.
2. **Parseo:** Convertir el texto a estructura JavaScript.
3. **Manipulación:** Buscar, agregar, fusionar o eliminar el elemento en memoria (asignando identificadores autoincrementales internos).
4. **Serialización:** Convertir la colección completa nuevamente a texto JSON.
5. **Escritura:** Sobreescribir el archivo íntegro en disco.


* **Resolución de rutas (`path.join` vs `process.cwd()`):** Depender de rutas relativas directas (como `./data/services.json`) es frágil porque se resuelven respecto al directorio desde donde se invocó el proceso en la terminal (`process.cwd()`). Utilizar `path.join(__dirname, ...)` construye una ruta absoluta anclada a la ubicación física del archivo de código, garantizando consistencia sin importar desde qué carpeta se ejecute el servidor.


### 5. Límites Técnicos de FileSystem (Anti-patterns y Escalabilidad)

* **Falta de atomicidad:** La operación `writeFile` no es atómica; primero trunca (vacía) el archivo existente y luego escribe los nuevos bytes. Si el servidor se cae o se interrumpe a mitad de escritura, el archivo queda vacío o corrupto (`SyntaxError: Unexpected end of JSON input`).
* **Condiciones de carrera (*Race Conditions*):** Si dos peticiones concurrentes leen el archivo al mismo tiempo, ambas obtienen la misma versión desactualizada; al escribir, la segunda petición sobreescribirá y destruirá los cambios realizados por la primera.
* **Escalabilidad y memoria:** Cargar archivos de varios gigabytes completos en RAM mediante `readFile` agota la memoria del proceso (*Heap Out of Memory*), exigiendo el uso de *Streams* (procesamiento por *chunks*) o la migración hacia bases de datos reales.



### Tips Prácticos de Arquitectura

* **Desacoplamiento por capas:** Nunca mezcles llamadas directas a `fs` dentro de las rutas o controladores. Encapsula toda la lógica de lectura y escritura dentro de clases administradoras (*Managers* o *DAOs*). Esto permite que, al migrar a una base de datos como MongoDB en el futuro, solo debas reemplazar la implementación interna del *Manager* sin alterar las rutas ni la lógica de negocio.
* **Prevención de fallos en directorios y archivos:** `writeFile` crea el archivo si no existe, pero falla con error `ENOENT` si las carpetas padre no existen previamente. Asegura siempre la estructura de directorios con `mkdir(..., { recursive: true })` y captura errores `ENOENT` en la lectura para inicializar arreglos vacíos `[]` por defecto.



| Dimensión Técnica | Persistencia en Memoria (RAM) | Persistencia en Archivo (FileSystem) | Base de Datos (Ej. MongoDB) |
| --- | --- | --- | --- |
| **Durabilidad** | Volátil (se pierde al reiniciar) | Persistente en disco local | Persistente y replicable |
| **Concurrencia** | Segura en un solo hilo | Riesgo alto de *Race Conditions* | Control transaccional y bloqueos |
| **Atomicidad** | N/A | No atómica (trunca al escribir) | Operaciones atómicas nativas |
| **Consultas** | Filtrado manual en JS | Carga completa en RAM + filtro JS | Motores de búsqueda e índices|

---

# Contenido o Material de Clase

### Sesión 1: Consolidación de Persistencia con FileSystem

* **Temas clave y aclaraciones del docente:**
* Impacto real de los métodos síncronos en producción y necesidad de adoptar `fs.promises` con `async/await` para proteger el Event Loop.
* Desglose paso a paso del ciclo transaccional en disco: Lectura -> Parseo -> Manipulación -> Serialización -> Escritura.
* Manejo preventivo de errores `ENOENT` mediante bloques `try/catch` para retornar un arreglo vacío `[]` cuando el archivo aún no ha sido creado.


* **Demos y actividades:**
* **Code Clinic: El Manager quebrado (25 min):** Refactorización en vivo de un `ProductManager` con tres fallas críticas: falta de `await` en promesas, lectura previa a la finalización de escritura y errores de parseo por cadenas vacías.
* **Debate de Arquitectura: FileSystem vs. Databases (20 min):** Análisis en subsalas sobre rendimiento, concurrencia e integridad de datos. Conclusión: FileSystem es apto para configuraciones iniciales o registro de *logs*, pero riesgoso para transacciones concurrentes masivas.



### Sesión 2: Masterclass - Consolidación de Persistencia con FileSystem

* **Temas clave y aclaraciones del docente:**
* **Atomicidad simulada:** Explicación de que `writeFile` vacía el archivo antes de escribir y la importancia de validar datos previamente para evitar corrupción.
* **Fusión de datos (*Merge*) en actualizaciones:** Al actualizar un registro (`updateService` / `updateById`), se deben combinar las propiedades nuevas con las existentes preservando los valores no enviados y la propiedad `id` intacta.
* **Casos de uso industriales:** Aplicación de FileSystem en entornos reales antes de bases de datos para almacenamiento de logs con `fs.appendFile` y archivos de configuración `.env` o `config.json`.


* **Demos y actividades:**
* **Activación: Memoria vs. Disco (12 min):** Diagnóstico sobre la supervivencia de datos ante el reinicio del proceso de Node.js.
* **Debugging Colectivo: El Misterio del JSON Vacío (20 min):** Resolución de un caso donde la ausencia de `await` provoca que una lectura simultánea sobreescriba el archivo dejando un JSON vacío.
* **Challenge Express: CRUD Robusto (35 min):** Refactorización individual del método de actualización aplicando lectura, búsqueda por ID, fusión segura de propiedades y escritura.
* **Demo: Casos de Uso en la Industria (15 min):** Implementación en vivo de un sistema de registro de eventos de error con marcas de tiempo (*timestamps*).

### Ejercicio de Guía Práctica: Implementación de `ProductManager`

* **Enunciado y objetivo:** Construir la clase `ProductManager` con persistencia asíncrona en disco sobre la ruta definida en `this.path`, implementando `getProducts()` (retorna la lista parseada o `[]` si el archivo no existe) y `addProduct(product)` (lee los datos existentes, calcula un `id` incremental basado en el último elemento, agrega el producto y sobreescribe el archivo).
* **Decisiones de diseño y criterio de verificación:**
* Se encapsula la lectura en un `try/catch` filtrando `error.code === 'ENOENT'` para tolerar la ausencia inicial del archivo sin detener el servidor.
* El `id` se calcula evaluando el último elemento del arreglo existente (`length > 0 ? last.id + 1 : 1`) y se serializa con indentación (`null, 2`).
* **Verificación:** Al instanciar la clase sin archivo previo e invocar `addProduct({ title: "Teclado", price: 25 })`, debe crearse el archivo físico en disco conteniendo el arreglo con el objeto y `"id": 1`.


```text
Flujo de persistencia segura en ProductManager:
[addProduct(data)] ──> [getProducts()] ──(¿Existe archivo?)──> Sí: JSON.parse()
                                              │
                                              └── No (ENOENT): retorna []
                                              ▼
[fs.writeFile(JSON.stringify)] <── [push({ id: lastId + 1, ...data })]

```

### Errores Comunes y Casos Límite Identificados en Clase

* **Archivo JSON corrupto o en blanco (0 bytes):** Ocurre si el proceso se interrumpe mientras `fs.writeFile` trunca y reescribe el archivo, o si se lee un archivo vacío sin validar antes de ejecutar `JSON.parse()`. Solución: validar contenido y proteger la lectura con `try/catch`.
* **Error `ENOENT` en directorios padre:** Intentar escribir en `src/data/archivo.json` cuando la carpeta `data/` no existe hace colapsar la escritura. Solución: asegurar la ruta con `fs.mkdir(..., { recursive: true })`.
* **Lectura en formato `Buffer`:** Omitir `'utf-8'` en `fs.readFile` devuelve bytes crudos en lugar de texto, provocando fallos en `JSON.parse()`.
* **Fallas por rutas relativas:** Usar `./data/archivo.json` depende de la carpeta desde donde se lance la terminal (`process.cwd()`). Solución: usar `path.join(__dirname, ...)`.

---

2. **Recurso `bookings` (`BookingManager.js` y `bookings.router.js`):**
* **Modelo de datos:** `{ id, clientName, clientEmail, date, time, status, services: [] }`.
* **Normalización por referencia:** Dentro del arreglo `services` de cada reserva no se embebe el objeto completo del servicio, sino una referencia estructurada como `{ service: idDelServicio, quantity: 1 }`. Esto evita inconsistencias si el precio o nombre del servicio se actualiza posteriormente en `services.json`.
* **Control de duplicados:** Al agregar un servicio que ya se encuentra presente en el arreglo `services` de la reserva, se debe incrementar su propiedad `quantity` en lugar de insertar un objeto duplicado.
* **`POST /api/bookings`:** Crea una nueva reserva con `id` autogenerado (puede iniciar con el arreglo `services` vacía).
* **`GET /api/bookings/:bid`:** Consulta y devuelve una reserva específica por su `id`.
* **`POST /api/bookings/:bid/services/:sid`:** Valida previamente que tanto la reserva (`bid`) como el servicio (`sid`) existan en sus respectivos archivos JSON, y asocia o incrementa el servicio en la reserva.



# Bibliografía y Recursos del Curso

* **Documentación oficial y guías del módulo (Semana 3):**
* *Persistencia de datos con archivos JSON* — Material teórico del curso sobre almacenamiento en disco frente a memoria RAM.
* *Lectura y escritura asíncrona con `fs.promises*` — Documentación sobre operaciones no bloqueantes con `readFile`, `writeFile`, codificación `'utf-8'` y manejo de excepciones.
* *`ServiceManager` con FileSystem* — Guía de diseño de capas administradoras y organización de proyectos en `src/data/` y `src/managers/`.
* *API inicial de servicios y reservas con FileSystem* — Consigna oficial de la pre-entrega.
* **Material ampliado y actividades de clase:**
* *Repositorio de contenidos del curso* — Bibliografía, links de interés y herramientas complementarias disponibles para los estudiantes.
* *Cuestionario de tarea `#FindTheBug*` — Formulario de repaso asincrónico con preguntas de opción múltiple, verdadero/falso y selección múltiple sobre los temas vistos en clase.
* *Guiones de Sesiones en Vivo: Consolidación y Masterclass de Persistencia con FileSystem* — Material de prácticas (`Code Clinic: El Manager quebrado`, `Debugging Colectivo: El Misterio del JSON Vacío` y `Challenge Express: CRUD Robusto`).
