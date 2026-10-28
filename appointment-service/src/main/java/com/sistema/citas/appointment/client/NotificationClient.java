package com.sistema.citas.appointment.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

/**
 * Cliente HTTP declarativo (OpenFeign) para comunicarse con notification-service.
 * Registra las notificaciones de confirmación de citas vía Eureka.
 */
@FeignClient(name = "notification-service")
public interface NotificationClient {

    /**
     * Envía una notificación para ser registrada en notification-service.
     *
     * @param request Datos de la notificación a enviar
     * @return Respuesta con los datos de la notificación guardada
     */
    @PostMapping("/notifications")
    NotificationResponse sendNotification(@RequestBody CreateNotificationRequest request);
}
