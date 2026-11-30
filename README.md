# Sistema Distribuido de Reservas y Notificación de Citas

Proyecto de la materia **Programación de Servicios Web**. Sistema de gestión de citas
médicas implementado como una arquitectura de microservicios con Spring Boot y Spring Cloud.

## Arquitectura

```
Cliente (Postman)
     |
     v
appointment-service :8082 -----> notification-service :8083
     |            (notifica)
     | (valida paciente)
     v
patient-service :8081
     |
     v
Base de datos propia

Todos se registran en:
eureka-server :8761
```

## Servicios

| Servicio            | Puerto | Responsabilidad                        |
|---------------------|--------|-----------------------------------------|
| `eureka-server`     | 8761   | Registro y descubrimiento de servicios |
| `patient-service`   | 8081   | Registro y consulta de pacientes       |
| `appointment-service` | 8082 | Reserva de citas y agenda              |
| `notification-service` | 8083 | Envío de confirmaciones por WhatsApp   |

## Stack

| Tecnologia              | Version        |
|-------------------------|----------------|
| Java                    | 17 LTS         |
| Spring Boot             | 4.1.1          |
| Spring Cloud            | 2025.1.3       |
| Spring Data JPA + H2    | (en memoria)   |
| Build                   | Maven Wrapper  |
| Frontend                | React 19 + Vite + TypeScript + Tailwind CSS |

## Como ejecutar

### Con Docker (recomendado)

Para enviar mensajes reales, crea en Meta una plantilla aprobada en español mexicano
con el texto `Su cita con {{1}} está confirmada para el {{2}}.` y configura sus datos
de acceso antes de levantar el sistema. Las credenciales se leen del entorno y no deben
guardarse en el repositorio. Registra el consentimiento del paciente al reservar la cita;
si no autorizó recibir mensajes, el sistema omite el envío. En PowerShell:

```powershell
$env:WHATSAPP_META_ACCESS_TOKEN = "<token de acceso>"
$env:WHATSAPP_META_PHONE_NUMBER_ID = "<ID del número de WhatsApp Business>"
$env:WHATSAPP_META_GRAPH_API_VERSION = "<versión vigente de Graph API>"
$env:WHATSAPP_META_TEMPLATE_NAME = "<nombre exacto de la plantilla aprobada>"
$env:WHATSAPP_META_LANGUAGE_CODE = "es_MX"
docker compose up --build
```

También puedes copiar `.env.example` como `.env` en la raíz y completar los valores
localmente (`.env` está ignorado por Git).
Sin estos valores el sistema inicia normalmente y conserva las citas, pero los intentos
autorizados se guardan con estado `FAILED`. Si no hay consentimiento, se registra como
`SKIPPED` y no se contacta a Meta. El estado `SENT` significa que Meta aceptó
el mensaje; no confirma que haya sido entregado o leído. Para reflejar acuses de entrega
se requeriría configurar además un webhook público de Meta.

Levanta `patient-service` en `http://localhost:8081`. El healthcheck del contenedor
espera a que `GET /patients` responda antes de marcarlo como `healthy`.

Para ver el estado y los logs:

```powershell
docker compose ps
docker compose logs -f patient-service
```

Para detener:

```powershell
docker compose down
```

## Guía Rápida de Comandos (PowerShell)

Una vez iniciado el sistema (ya sea con Docker o con Maven), puedes abrir una terminal de PowerShell y ejecutar los siguientes comandos en orden:

### 1. Pacientes (`patient-service` :8081)

**Listar todos los pacientes existentes**:
```powershell
Invoke-RestMethod -Uri "http://localhost:8081/patients" -Method Get
```

**Agregar un nuevo paciente**:
```powershell
Invoke-RestMethod -Uri "http://localhost:8081/patients" -Method Post -ContentType "application/json" -Body '{"firstName":"Mariana","lastName":"Suarez","email":"mariana.suarez@ejemplo.com","phone":"+52 55 9999 8888"}'
```

**Consultar el paciente por su ID**:
```powershell
Invoke-RestMethod -Uri "http://localhost:8081/patients/1" -Method Get
```

---

### 2. Citas (`appointment-service` :8082)

**Prueba de validación: Intentar reservar cita con paciente inexistente (Retorna `404 Not Found`)**:
```powershell
Invoke-RestMethod -Uri "http://localhost:8082/appointments" -Method Post -ContentType "application/json" -Body '{"patientId":99999,"doctorName":"Dr. Roberto Gomez","dateTime":"2026-11-28T10:00:00","reason":"Chequeo"}'
```

**Reservar una cita médica exitosa (con paciente válido `patientId: 1`)**:
> Esta llamada valida al paciente vía OpenFeign y guarda la cita. Agrega `whatsappOptIn:true`
> solo si el paciente autorizó la confirmación por WhatsApp.
```powershell
Invoke-RestMethod -Uri "http://localhost:8082/appointments" -Method Post -ContentType "application/json" -Body '{"patientId":1,"doctorName":"Dr. Roberto Gomez","dateTime":"2026-11-28T10:00:00","reason":"Chequeo general","whatsappOptIn":true}'
```

**Prueba de conflicto de agenda: Intentar solapar cita con el mismo médico (Retorna `409 Conflict`)**:
```powershell
Invoke-RestMethod -Uri "http://localhost:8082/appointments" -Method Post -ContentType "application/json" -Body '{"patientId":2,"doctorName":"Dr. Roberto Gomez","dateTime":"2026-11-28T10:00:00","reason":"Segunda consulta horario ocupado"}'
```

**Consultar todas las citas agendadas**:
```powershell
Invoke-RestMethod -Uri "http://localhost:8082/appointments" -Method Get
```

---

### 3. Notificaciones (`notification-service` :8083)

**Ver todas las confirmaciones de WhatsApp generadas en el sistema**:
```powershell
Invoke-RestMethod -Uri "http://localhost:8083/notifications" -Method Get
```

**Filtrar notificaciones por paciente (`patientId: 1`)**:
```powershell
Invoke-RestMethod -Uri "http://localhost:8083/notifications?patientId=1" -Method Get
```

**Consultar una notificación por su ID**:
```powershell
Invoke-RestMethod -Uri "http://localhost:8083/notifications/1" -Method Get
```

---

### 4. Monitoreo y Consolas Web

- **Dashboard Eureka**: `http://localhost:8761` (Muestra los 3 microservicios registrados en estado `UP`).
- **Consola H2 Pacientes**: `http://localhost:8081/h2-console` (`jdbc:h2:mem:patients`, user `sa`, sin pass).
- **Consola H2 Citas**: `http://localhost:8082/h2-console` (`jdbc:h2:mem:appointments`, user `sa`, sin pass).
- **Consola H2 Notificaciones**: `http://localhost:8083/h2-console` (`jdbc:h2:mem:notifications`, user `sa`, sin pass).


### Con Maven

Cada servicio se compila y se levanta por separado.

En Windows:

```powershell
# eureka-server (puerto 8761 - levantar primero)
cd eureka-server
.\mvnw.cmd spring-boot:run

# patient-service (puerto 8081)
cd patient-service
.\mvnw.cmd spring-boot:run

# appointment-service (puerto 8082)
cd appointment-service
.\mvnw.cmd spring-boot:run

# notification-service (puerto 8083)
cd notification-service
.\mvnw.cmd spring-boot:run
```

#### Panel de Eureka Server (:8761)

- Dashboard web: `http://localhost:8761`
- Registro de apps: `http://localhost:8761/eureka/apps`

#### Endpoints de `patient-service` (:8081)

- `GET http://localhost:8081/patients`
- `GET http://localhost:8081/patients/{id}`
- `POST http://localhost:8081/patients` (Crear paciente, retorna `201 Created` y header `Location`)
  ```json
  {
    "firstName": "Carlos",
    "lastName": "Mendoza",
    "email": "carlos.mendoza@ejemplo.com",
    "phone": "+52 55 5555 0404"
  }
  ```
- Consola H2: `http://localhost:8081/h2-console` (JDBC URL `jdbc:h2:mem:patients`, user `sa`, sin password)

#### Endpoints de `appointment-service` (:8082)

- `GET http://localhost:8082/appointments` (Lista todas las citas)
- `GET http://localhost:8082/appointments?patientId=1` (Filtra citas de un paciente)
- `GET http://localhost:8082/appointments/{id}` (Consulta cita por ID)
- `POST http://localhost:8082/appointments` (Reserva cita con validación de paciente, regla de conflicto anti-solapamiento y notificación automática)
  ```json
  {
    "patientId": 1,
    "doctorName": "Dra. Maria Lopez",
    "dateTime": "2026-11-20T10:00:00",
    "reason": "Control médico"
  }
  ```
  *Validación de paciente*: Consulta a `patient-service` vía OpenFeign y Eureka; si el paciente no existe, responde `404 Not Found`.
  *Regla de conflicto*: Si el médico o el paciente ya tienen una cita agendada en la misma fecha y hora, responde `409 Conflict`.
  *Notificación automática*: Al confirmar la cita, despacha la notificación a `notification-service` vía OpenFeign.
- `DELETE http://localhost:8082/appointments/{id}` (Cancela la cita: pasa su estado a `CANCELLED` y libera el turno; responde `204 No Content`)
- Consola H2: `http://localhost:8082/h2-console` (JDBC URL `jdbc:h2:mem:appointments`, user `sa`, sin password)

#### Endpoints de `notification-service` (:8083)

- `GET http://localhost:8083/notifications` (Lista todas las notificaciones)
- `GET http://localhost:8083/notifications?patientId=1` (Filtra notificaciones de un paciente)
- `GET http://localhost:8083/notifications?appointmentId=1` (Filtra notificaciones de una cita)
- `GET http://localhost:8083/notifications/{id}` (Consulta notificación por ID)
- `POST http://localhost:8083/notifications` (Registra e intenta enviar una confirmación por WhatsApp)
  ```json
  {
    "appointmentId": 1,
    "patientId": 1,
    "recipientEmail": "carlos.mendoza@ejemplo.com",
    "recipientPhone": "+52 55 5555 0404",
    "doctorName": "Dra. Maria Lopez",
    "appointmentDateTime": "2026-11-20T10:00:00",
    "whatsappOptIn": true
  }
  ```
  El mensaje usa la plantilla Meta configurada. La respuesta incluye canal, teléfono,
  estado del envío y, si falla, un motivo seguro para mostrar en el historial.
- Consola H2: `http://localhost:8083/h2-console` (JDBC URL `jdbc:h2:mem:notifications`, user `sa`, sin password)

## Frontend

Aplicación SPA en `frontend/` construida con **React 19 + Vite + TypeScript + Tailwind CSS**.

### Con Docker (recomendado)

```powershell
docker compose up --build
```

Luego abre `http://localhost:3000`. El contenedor `frontend` es nginx: sirve la SPA y hace
de reverse proxy hacia los microservicios, así que **no hace falta configurar CORS**.

### En desarrollo (hot reload)

```powershell
cd frontend
npm install
npm run dev
```

Vite levanta `http://localhost:5173` y redirige `/api/patients`, `/api/appointments` y
`/api/notifications` a los puertos 8081, 8082 y 8083 respectivamente (ver `vite.config.ts`).
El puerto 3000 queda reservado para el contenedor de nginx, así que ambos pueden convivir.

### Pantallas

| Ruta              | Descripción                                                        |
|-------------------|--------------------------------------------------------------------|
| `/`               | Panel con contadores de pacientes, citas y notificaciones           |
| `/pacientes`      | Listado y búsqueda de pacientes                                     |
| `/pacientes/nuevo`| Alta de paciente (valida email duplicado → `409`)                   |
| `/citas`          | Agenda con filtro por paciente y acción de cancelar                 |
| `/citas/nueva`    | Reserva de cita (valida paciente vía Feign y conflictos → `409`)     |
| `/notificaciones` | Historial de confirmaciones de WhatsApp con estado y teléfono         |
| `/servicios`      | Estado de los microservicios y accesos a Eureka / consolas H2        |

### Interfaz

- **Tema oscuro por defecto** con conmutador a claro. La preferencia se guarda en
  `localStorage` (`sistema-citas:theme`) y un script en `index.html` la aplica antes del
  primer pintado para evitar el parpadeo.
- **Sistema de diseño** con tokens CSS (`--canvas`, `--surface`, `--ink`, `--brand`, etc.)
  expuestos a Tailwind mediante `@theme`, con tipografías Inter y Space Grotesk
  (solo subset latino).
- **Panel** con tarjetas de métricas y gráficos de `recharts`: torta de estado de las citas,
  barras de citas por médico y línea de notificaciones de los últimos 7 días.
- **Agenda** con vista de tabla o calendario semanal (7 columnas, chips por médico),
  modal de detalle y cancelación con confirmación.
- **Feedback**: toasts con `sonner`, skeletons de carga, estados vacíos ilustrados y
  alertas en línea que muestran el `message` real del backend.
- **Movimiento** con `motion`: transición entre páginas, entrada de filas y modales.
- **Rendimiento**: rutas con `React.lazy` + `Suspense`. El arranque carga ~142 kB gzip de JS
  (React, router, motion) y cada página añade entre 1,5 y 4,5 kB gzip; el panel suma
  ~133 kB gzip por `recharts`.

### Manejo de errores del backend

Los `@RestControllerAdvice` exponen el motivo real en el campo `message` del JSON
(`404` paciente inexistente, `409` email duplicado o conflicto de agenda, `503` servicio
caído) y los `400` incluyen un mapa `errors` con el detalle por campo. El front muestra
esos mensajes directamente en el formulario o en un banner.

## Docker

Cada servicio lleva un `Dockerfile` multi-stage:

| Etapa   | Imagen                    | Que hace                                    |
|---------|---------------------------|---------------------------------------------|
| `build` | `eclipse-temurin:17-jdk`  | `./mvnw package -DskipTests`                |
| runtime | `eclipse-temurin:17-jre`  | Corre el jar como usuario no-root `spring`  |

Se usa el Maven Wrapper del repo, no una imagen de Maven, para que la version de
Maven sea la misma que en local. Hay un `.dockerignore` que excluye `target/` para
no pisar el jar construido con artefactos de la build local.

## Estado

- [x] Sesion 1 - patient-service: entidad, repositorio, consulta
- [x] Sesion 2 - H2 y persistencia
- [x] Sesion 3 - POST /patients
- [x] Sesion 4 - segundo servicio y regla de conflicto
- [x] Sesion 5 - Eureka server y registro de servicios
- [x] Sesion 6 - comunicacion entre servicios
- [x] Sesion 7 - notification-service
- [x] Sesion 8 - Docker
- [x] Sesion 9 - frontend React + Vite + TypeScript (SPA con proxy nginx)

## Nota sobre H2 en memoria

Cada servicio usa su propia base de datos en memoria. Los datos se pierden al detener
el proceso: es intencional, para que el sistema arranque sin dependencias externas.
