package com.sistema.citas.eureka;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.netflix.eureka.server.EnableEurekaServer;

/**
 * Servidor central de registro y descubrimiento de servicios (Netflix Eureka Server).
 *
 * Actúa como una "guía telefónica" para la arquitectura de microservicios:
 * - Cada microservicio (patient-service, appointment-service, notification-service)
 *   se registra en este servidor al arrancar mediante un nombre lógico.
 * - Mantiene el estado de salud de cada instancia mediante heartbeats periódicos.
 * - Expone un panel web de monitoreo en http://localhost:8761.
 */
@SpringBootApplication
@EnableEurekaServer
public class EurekaServerApplication {

    public static void main(String[] args) {
        SpringApplication.run(EurekaServerApplication.class, args);
    }
}
