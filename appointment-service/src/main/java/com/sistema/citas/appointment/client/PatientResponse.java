package com.sistema.citas.appointment.client;

/**
 * DTO que representa la respuesta obtenida de patient-service.
 * Contiene los datos básicos del paciente para validar su existencia.
 */
public record PatientResponse(
        Long id,
        String firstName,
        String lastName,
        String email,
        String phone
) {
}
