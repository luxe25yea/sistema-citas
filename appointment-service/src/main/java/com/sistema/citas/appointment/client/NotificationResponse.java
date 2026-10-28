package com.sistema.citas.appointment.client;

/**
 * DTO que representa la respuesta retornada por notification-service.
 */
public record NotificationResponse(
        Long id,
        Long appointmentId,
        Long patientId,
        String recipientEmail,
        String message,
        String status
) {
}
