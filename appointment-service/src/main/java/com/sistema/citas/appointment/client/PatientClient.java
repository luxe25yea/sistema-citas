package com.sistema.citas.appointment.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;

/**
 * Cliente HTTP declarativo (OpenFeign) para comunicarse con patient-service.
 *
 * Spring Cloud busca automáticamente las instancias de 'patient-service' registradas
 * en Eureka Server y envía la petición sin necesidad de configurar URLs fijas.
 */
@FeignClient(name = "patient-service")
public interface PatientClient {

    /**
     * Consulta un paciente por su ID en patient-service.
     *
     * @param id Identificador del paciente
     * @return Detalle del paciente si existe
     */
    @GetMapping("/patients/{id}")
    PatientResponse findById(@PathVariable("id") Long id);
}
