package com.sistema.citas.notification;

import java.util.List;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

/**
 * Repositorio Spring Data JPA para la entidad Notification.
 */
@Repository
public interface NotificationRepository extends JpaRepository<Notification, Long> {

    /**
     * Retorna el historial de notificaciones enviadas a un paciente específico.
     *
     * @param patientId Identificador del paciente
     * @return Lista de notificaciones
     */
    List<Notification> findByPatientId(Long patientId);

    /**
     * Retorna las notificaciones asociadas a una cita médica particular.
     *
     * @param appointmentId Identificador de la cita médica
     * @return Lista de notificaciones asociadas
     */
    List<Notification> findByAppointmentId(Long appointmentId);
}
