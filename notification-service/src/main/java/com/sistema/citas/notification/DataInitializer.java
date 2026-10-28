package com.sistema.citas.notification;

import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

/**
 * Inicializador de datos semilla para notification-service al arrancar.
 */
@Component
public class DataInitializer implements CommandLineRunner {

    private final NotificationRepository notificationRepository;

    public DataInitializer(NotificationRepository notificationRepository) {
        this.notificationRepository = notificationRepository;
    }

    @Override
    public void run(String... args) {
        notificationRepository.save(new Notification(
                1L,
                1L,
                "carlos.mendoza@ejemplo.com",
                "Su cita médica con Dra. Maria Lopez ha sido confirmada para 2026-11-10T10:00:00"
        ));

        notificationRepository.save(new Notification(
                2L,
                2L,
                "lucia.gomez@ejemplo.com",
                "Su cita médica con Dr. Juan Perez ha sido confirmada para 2026-11-15T15:30:00"
        ));
    }
}
