package com.sistema.citas.appointment;

import java.net.URI;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import com.sistema.citas.appointment.client.CreateNotificationRequest;
import com.sistema.citas.appointment.client.NotificationClient;
import com.sistema.citas.appointment.client.PatientClient;
import com.sistema.citas.appointment.client.PatientResponse;

import feign.FeignException;
import jakarta.validation.Valid;

/**
 * Controlador REST que expone los endpoints para la reserva y gestión de citas médicas.
 * Base path: /appointments
 */
@RestController
@RequestMapping("/appointments")
public class AppointmentController {

    private static final Logger LOGGER = LoggerFactory.getLogger(AppointmentController.class);

    private final AppointmentRepository appointmentRepository;
    private final PatientClient patientClient;
    private final NotificationClient notificationClient;

    // Inyección de dependencias por constructor
    public AppointmentController(
            AppointmentRepository appointmentRepository,
            PatientClient patientClient,
            NotificationClient notificationClient) {
        this.appointmentRepository = appointmentRepository;
        this.patientClient = patientClient;
        this.notificationClient = notificationClient;
    }

    /**
     * Endpoint GET /appointments
     * Lista todas las citas médicas registradas.
     * Opcionalmente permite filtrar por paciente si se proporciona el parámetro ?patientId={id}.
     *
     * @param patientId ID del paciente (opcional)
     * @return Lista de citas
     */
    @GetMapping
    public List<Appointment> findAll(@RequestParam(required = false) Long patientId) {
        if (patientId != null) {
            return appointmentRepository.findByPatientId(patientId);
        }
        return appointmentRepository.findAll();
    }

    /**
     * Endpoint GET /appointments/{id}
     * Busca y retorna el detalle de una cita por su ID.
     * Si no existe, retorna HTTP 404 Not Found.
     *
     * @param id Identificador de la cita
     * @return La cita encontrada
     */
    @GetMapping("/{id}")
    public Appointment findById(@PathVariable Long id) {
        return appointmentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No existe una cita con id " + id));
    }

    /**
     * Endpoint DELETE /appointments/{id}
     * Cancela una cita cambiando su estado a CANCELLED. Al quedar cancelada, deja
     * de ocupar el turno del médico y del paciente (las reglas de conflicto ignoran
     * las citas canceladas). Responde 204 No Content si la cancelación fue exitosa.
     *
     * @param id Identificador de la cita a cancelar
     * @return HTTP 204 No Content, o 404 si la cita no existe
     */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> cancel(@PathVariable Long id) {
        Appointment appointment = appointmentRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No existe una cita con id " + id));

        appointment.setStatus(AppointmentStatus.CANCELLED);
        appointmentRepository.save(appointment);

        return ResponseEntity.noContent().build();
    }

    /**
     * Endpoint POST /appointments
     * Reserva una nueva cita médica aplicando las reglas de conflicto de agenda.
     *
     * Regla 1: El médico no debe tener otra cita confirmada en la misma fecha y hora.
     * Regla 2: El paciente no debe tener otra cita confirmada en la misma fecha y hora.
     *
     * @param request DTO con los datos de la cita validado mediante @Valid
     * @return HTTP 201 Created con cabecera Location hacia /appointments/{id} y el cuerpo con la cita creada
     */
    @PostMapping
    public ResponseEntity<Appointment> create(@Valid @RequestBody CreateAppointmentRequest request) {
        // Validación preliminar: Verifica que el paciente exista en patient-service vía OpenFeign
        PatientResponse patient;
        try {
            patient = patientClient.findById(request.patientId());
        } catch (FeignException.NotFound e) {
            throw new ResponseStatusException(
                    HttpStatus.NOT_FOUND,
                    "No se puede reservar la cita: el paciente con id " + request.patientId() + " no existe.");
        } catch (FeignException e) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "No se pudo contactar a patient-service para validar al paciente. Intente más tarde.");
        }

        // Regla de conflicto 1: Verifica si el médico ya está ocupado en ese horario
        if (appointmentRepository.existsByDoctorNameAndDateTimeAndStatusNot(
                request.doctorName(),
                request.dateTime(),
                AppointmentStatus.CANCELLED)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Conflicto de agenda: El médico '" + request.doctorName()
                            + "' ya tiene una cita reservada en el horario " + request.dateTime());
        }

        // Regla de conflicto 2: Verifica si el paciente ya tiene otra cita en ese mismo horario
        if (appointmentRepository.existsByPatientIdAndDateTimeAndStatusNot(
                request.patientId(),
                request.dateTime(),
                AppointmentStatus.CANCELLED)) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "Conflicto de agenda: El paciente con id " + request.patientId()
                            + " ya tiene otra cita reservada en el horario " + request.dateTime());
        }

        // Creación y persistencia de la nueva cita médica
        Appointment appointment = new Appointment(
                request.patientId(),
                request.doctorName(),
                request.dateTime(),
                request.reason()
        );
        Appointment saved = appointmentRepository.save(appointment);

        // Envío desacoplado de la notificación hacia notification-service vía OpenFeign
        try {
            notificationClient.sendNotification(new CreateNotificationRequest(
                    saved.getId(),
                    patient.id(),
                    patient.email(),
                    patient.phone(),
                    saved.getDoctorName(),
                    saved.getDateTime(),
                    request.whatsappOptIn()
            ));
        } catch (FeignException e) {
            // Tolerancia a fallos: La indisponibilidad del servicio de notificaciones no aborta la reserva
            LOGGER.warn("No se pudo registrar la notificación para la cita {} (HTTP {}).",
                    saved.getId(), e.status());
        }

        // Construcción de la URI del nuevo recurso creado (/appointments/{id})
        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(saved.getId())
                .toUri();

        // Retorna HTTP 201 Created con el header Location
        return ResponseEntity.created(location).body(saved);
    }
}
