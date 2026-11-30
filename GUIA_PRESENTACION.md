# Guía para presentar el sistema de citas

## 1. ¿Qué lenguajes y tecnologías usé?

- **Frontend:** TypeScript con React. Los archivos `.tsx` combinan TypeScript con la estructura visual de React; Tailwind CSS se usa para los estilos. Vite compila la aplicación y permite ejecutarla en desarrollo.
- **Backend:** Java 17 con Spring Boot. Los servicios exponen APIs REST que reciben y devuelven JSON.
- **Persistencia:** Spring Data JPA se comunica con una base H2 independiente por servicio. H2 está configurada en memoria, así que los datos se pierden al detener o reiniciar los servicios.
- **Comunicación y ejecución:** Spring Cloud Eureka registra y descubre servicios; OpenFeign permite que un servicio invoque a otro. Docker Compose levanta los contenedores.
- **Configuración:** YAML configura los servicios y Docker Compose; Maven compila el backend.

> Tailwind CSS, React, Spring Boot y Vite son herramientas/frameworks, no lenguajes de programación.

## 2. Arquitectura en una frase

El navegador usa la aplicación React; Nginx sirve el frontend y enruta sus solicitudes al microservicio correspondiente. `appointment-service` valida pacientes con `patient-service` y solicita a `notification-service` guardar y enviar la confirmación. Eureka facilita el descubrimiento entre servicios.

```text
Navegador
   │
   ▼
Frontend React + TypeScript (Nginx :3000)
   ├── /api/patients       ──► patient-service       :8081
   ├── /api/appointments   ──► appointment-service   :8082
   └── /api/notifications  ──► notification-service  :8083

appointment-service ──OpenFeign/Eureka──► patient-service
appointment-service ──OpenFeign/Eureka──► notification-service

Los servicios se registran en eureka-server :8761
```

En las rutas del navegador aparece el prefijo `/api`. Nginx lo elimina al reenviar la solicitud: por ejemplo, `/api/patients` llega al controlador como `/patients`. Si se llama directamente a los puertos de los servicios, no se escribe `/api`.

## 3. ¿Para qué sirve cada servicio?

| Servicio | Puerto | Responsabilidad |
|---|---:|---|
| `frontend` | 3000 | Interfaz para administrar pacientes, citas, notificaciones y consultar el estado de los servicios. Nginx sirve la SPA y hace de proxy de API. |
| `patient-service` | 8081 | Registra y consulta pacientes; evita emails duplicados. |
| `appointment-service` | 8082 | Consulta, reserva y cancela citas; valida que el paciente exista y evita conflictos de horario. |
| `notification-service` | 8083 | Guarda el historial e intenta enviar la confirmación por WhatsApp cuando existe consentimiento. |
| `eureka-server` | 8761 | Registro donde los servicios se anuncian y se descubren entre sí. También muestra un dashboard. |

Cada servicio de negocio tiene su propia base H2 en memoria. Esto los mantiene separados, pero los datos son temporales.

## 4. Endpoints REST

En los ejemplos siguientes, las direcciones van directo al backend; por eso no llevan `/api`.

### `patient-service` — `http://localhost:8081`

| Método y ruta | Para qué sirve | Respuesta habitual |
|---|---|---|
| `GET /patients` | Lista los pacientes registrados. | `200 OK` |
| `GET /patients/{id}` | Consulta un paciente por ID. | `200 OK`; `404 Not Found` si no existe. |
| `POST /patients` | Registra un paciente. Requiere nombre, apellido, email y teléfono. | `201 Created`; `400 Bad Request` por validación; `409 Conflict` si el email ya existe. |

Ejemplo de cuerpo para `POST /patients`:

```json
{
  "firstName": "Mariana",
  "lastName": "Suarez",
  "email": "mariana.suarez@example.com",
  "phone": "+52 55 5555 0101"
}
```

### `appointment-service` — `http://localhost:8082`

| Método y ruta | Para qué sirve | Respuesta habitual |
|---|---|---|
| `GET /appointments` | Lista todas las citas. | `200 OK` |
| `GET /appointments?patientId=1` | Filtra citas por paciente. | `200 OK` |
| `GET /appointments/{id}` | Consulta una cita por ID. | `200 OK`; `404 Not Found` si no existe. |
| `POST /appointments` | Reserva una cita después de validar al paciente y comprobar conflictos de médico y paciente en ese horario. | `201 Created`; `400` por validación; `404` si el paciente no existe; `409` si hay conflicto; `503` si no puede validar al paciente. |
| `DELETE /appointments/{id}` | Cancela una cita cambiando su estado a `CANCELLED`; el turno deja de contar como ocupado. | `204 No Content`; `404` si no existe. |

Ejemplo de cuerpo para `POST /appointments`:

```json
{
  "patientId": 1,
  "doctorName": "Dra. Laura Méndez",
  "dateTime": "2027-01-15T10:00:00",
  "reason": "Control médico",
  "whatsappOptIn": true
}
```

`dateTime` usa formato ISO de fecha y hora local (`LocalDateTime`) y debe estar en el futuro. `whatsappOptIn` debe ser `true` solamente si el paciente autorizó recibir la confirmación.

### `notification-service` — `http://localhost:8083`

| Método y ruta | Para qué sirve | Respuesta habitual |
|---|---|---|
| `GET /notifications` | Lista el historial de notificaciones. | `200 OK` |
| `GET /notifications?patientId=1` | Filtra por paciente. | `200 OK` |
| `GET /notifications?appointmentId=1` | Filtra por cita. | `200 OK` |
| `GET /notifications/{id}` | Consulta una notificación por ID. | `200 OK`; `404 Not Found` si no existe. |
| `POST /notifications` | Registra una notificación e intenta enviarla por WhatsApp. Normalmente lo invoca `appointment-service`. | `201 Created`; el resultado del envío queda guardado en el recurso. |

Los estados de notificación incluyen `SENT`, `PENDING`, `FAILED` y `SKIPPED`. `SENT` significa que Meta aceptó la solicitud; no garantiza que el mensaje se haya entregado o leído. Sin consentimiento, el envío se omite (`SKIPPED`). Para mensajes reales hacen falta las credenciales de Meta y una plantilla aprobada.

### `eureka-server` — `http://localhost:8761`

- `GET /` abre el dashboard web de Eureka.
- `GET /eureka/apps` muestra las aplicaciones registradas.

## 5. Recorrido de una reserva

1. El usuario elige un paciente, médico, fecha y motivo en el frontend.
2. El frontend envía `POST /api/appointments` a Nginx.
3. Nginx lo reenvía a `appointment-service` como `POST /appointments`.
4. `appointment-service` consulta a `patient-service` por medio de OpenFeign y Eureka.
5. Si el paciente existe, valida que ni el médico ni el paciente tengan otra cita confirmada en ese horario.
6. Guarda la cita y solicita a `notification-service` generar la confirmación.
7. `notification-service` guarda el resultado y, si hay consentimiento y configuración de Meta, intenta enviar el WhatsApp.

Si el envío de WhatsApp falla, la cita ya guardada no se elimina. El historial conserva el resultado del intento.

## 6. Pantallas del frontend

| Ruta | Función |
|---|---|
| `/` | Panel con agenda próxima y resúmenes. |
| `/pacientes` | Buscar y consultar pacientes. |
| `/pacientes/nuevo` | Registrar paciente. |
| `/citas` | Consultar citas en tabla o semana, filtrar por paciente y cancelar. |
| `/citas/nueva` | Reservar una cita y registrar el consentimiento opcional de WhatsApp. |
| `/notificaciones` | Consultar y filtrar el historial de confirmaciones. |
| `/servicios` | Revisar respuestas de APIs y abrir consolas de infraestructura. |

## 7. Demostración recomendada

1. Abre `http://localhost:3000` y presenta el panel.
2. En **Pacientes**, muestra la búsqueda y registra un paciente de prueba.
3. En **Citas**, crea una cita futura para ese paciente. Para esta demostración puedes dejar `whatsappOptIn` desmarcado si Meta no está configurado.
4. Muestra la cita en la agenda y el registro de notificación en **Notificaciones**.
5. Intenta reservar otra cita para el mismo paciente y horario: el backend debe rechazar el conflicto con `409 Conflict`.
6. Cancela la primera cita y explica que se conserva con estado `CANCELLED`; no se borra físicamente.

## 8. Guion breve para exponer

> “Desarrollé un sistema de citas médicas con una interfaz en React y TypeScript y un backend Java con Spring Boot. Separé pacientes, citas y notificaciones en microservicios independientes. El servicio de citas valida la existencia del paciente y evita conflictos de horario; luego registra la solicitud de confirmación por WhatsApp. Eureka permite descubrir los servicios y OpenFeign facilita la comunicación entre ellos. El frontend se sirve con Nginx, que también enruta las llamadas a las APIs. Para esta versión usamos bases H2 en memoria, así que los datos se reinician al apagar los servicios.”

### Preguntas que podrían hacerte

- **¿Por qué microservicios?** Para separar responsabilidades y que cada servicio tenga una función y una API claras.
- **¿Cómo se comunican?** El navegador usa REST/JSON a través de Nginx; entre servicios se usa OpenFeign con descubrimiento de Eureka.
- **¿Qué pasa si se repite el horario?** `appointment-service` responde `409 Conflict` si el médico o el paciente ya tiene una cita confirmada en ese momento.
- **¿WhatsApp está garantizado?** No. Se requiere configuración de Meta y consentimiento; además, la aceptación de Meta no equivale a confirmación de entrega o lectura.
- **¿Se conservan los datos al reiniciar?** No en esta versión: H2 está en memoria y cada servicio tiene su propia base temporal.

## 9. Arranque rápido

Desde la raíz del proyecto:

```powershell
docker compose up --build
```

Después abre `http://localhost:3000`. Para revisar los contenedores:

```powershell
docker compose ps
```
