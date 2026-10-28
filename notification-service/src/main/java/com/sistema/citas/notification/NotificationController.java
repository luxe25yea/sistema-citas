package com.sistema.citas.notification;

import java.net.URI;
import java.util.List;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.web.servlet.support.ServletUriComponentsBuilder;

import jakarta.validation.Valid;

/**
 * Controlador REST para el registro y consulta de notificaciones de citas.
 * Base path: /notifications
 */
@RestController
@RequestMapping("/notifications")
public class NotificationController {

    private final NotificationRepository notificationRepository;

    public NotificationController(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    /**
     * Endpoint GET /notifications
     * Lista todas las notificaciones registradas.
     * Permite filtrar opcionalmente por patientId o appointmentId.
     *
     * @param patientId Identificador del paciente (opcional)
     * @param appointmentId Identificador de la cita (opcional)
     * @return Lista de notificaciones
     */
    @GetMapping
    public List<Notification> findAll(
            @RequestParam(required = false) Long patientId,
            @RequestParam(required = false) Long appointmentId) {
        if (patientId != null) {
            return notificationRepository.findByPatientId(patientId);
        }
        if (appointmentId != null) {
            return notificationRepository.findByAppointmentId(appointmentId);
        }
        return notificationRepository.findAll();
    }

    /**
     * Endpoint GET /notifications/{id}
     * Retorna una notificación por su identificador primario.
     *
     * @param id Identificador de la notificación
     * @return Notificación encontrada o HTTP 404
     */
    @GetMapping("/{id}")
    public Notification findById(@PathVariable Long id) {
        return notificationRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No existe una notificación con id " + id));
    }

    /**
     * Endpoint POST /notifications
     * Registra y simula el envío de una nueva notificación.
     *
     * @param request Datos de la notificación validados con @Valid
     * @return HTTP 201 Created con cabecera Location y el cuerpo con la notificación creada
     */
    @PostMapping
    public ResponseEntity<Notification> create(@Valid @RequestBody CreateNotificationRequest request) {
        Notification notification = new Notification(
                request.appointmentId(),
                request.patientId(),
                request.recipientEmail(),
                request.message()
        );

        Notification saved = notificationRepository.save(notification);

        URI location = ServletUriComponentsBuilder.fromCurrentRequest()
                .path("/{id}")
                .buildAndExpand(saved.getId())
                .toUri();

        return ResponseEntity.created(location).body(saved);
    }
}
