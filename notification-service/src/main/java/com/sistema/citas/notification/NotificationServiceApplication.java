package com.sistema.citas.notification;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.boot.context.properties.EnableConfigurationProperties;

/**
 * Microservicio de notificación de citas médicas.
 * Se registra como cliente de Eureka Server y escucha peticiones de registro de notificaciones.
 */
@SpringBootApplication
@EnableConfigurationProperties(WhatsAppMetaProperties.class)
public class NotificationServiceApplication {

    public static void main(String[] args) {
        SpringApplication.run(NotificationServiceApplication.class, args);
    }
}
