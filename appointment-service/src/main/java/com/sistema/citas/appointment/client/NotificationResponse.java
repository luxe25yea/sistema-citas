package com.sistema.citas.appointment.client;

import java.time.LocalDateTime;

/**
 * DTO que representa la respuesta retornada por notification-service.
 */
public record NotificationResponse(
        Long id,
        Long appointmentId,
        Long patientId,
        String recipientEmail,
        String recipientPhone,
        String message,
        LocalDateTime createdAt,
        String channel,
        String providerMessageId,
        String deliveryError,
        String status
) {
}
