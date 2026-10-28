package com.sistema.citas.notification;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

/**
 * DTO para la creación de notificaciones vía POST /notifications.
 */
public record CreateNotificationRequest(
        @NotNull(message = "El id de la cita es obligatorio")
        Long appointmentId,

        @NotNull(message = "El id del paciente es obligatorio")
        Long patientId,

        @NotBlank(message = "El correo de destino es obligatorio")
        @Email(message = "El formato de correo no es válido")
        String recipientEmail,

        @NotBlank(message = "El mensaje de la notificación no puede estar vacío")
        String message
) {
}
