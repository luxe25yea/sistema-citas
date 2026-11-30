package com.sistema.citas.notification;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.NotBlank;
import java.time.LocalDateTime;

/**
 * DTO para la creación de notificaciones vía POST /notifications.
 */
public record CreateNotificationRequest(
        @NotNull(message = "El id de la cita es obligatorio")
        Long appointmentId,

        @NotNull(message = "El id del paciente es obligatorio")
        Long patientId,

        @Email(message = "El formato de correo no es válido")
        String recipientEmail,

        @NotBlank(message = "El teléfono de destino es obligatorio")
        String recipientPhone,

        @NotBlank(message = "El nombre del médico es obligatorio")
        String doctorName,

        @NotNull(message = "La fecha y hora de la cita son obligatorias")
        LocalDateTime appointmentDateTime,

        Boolean whatsappOptIn
) {
}
