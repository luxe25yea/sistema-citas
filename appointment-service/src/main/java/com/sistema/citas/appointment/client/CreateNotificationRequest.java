package com.sistema.citas.appointment.client;

/**
 * DTO para solicitar el registro de una notificación en notification-service.
 */
public record CreateNotificationRequest(
        Long appointmentId,
        Long patientId,
        String recipientEmail,
        String recipientPhone,
        String doctorName,
        java.time.LocalDateTime appointmentDateTime,
        Boolean whatsappOptIn
) {
}
