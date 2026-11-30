package com.sistema.citas.appointment.client;

import org.springframework.cloud.openfeign.FeignClient;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;

/**
 * Cliente HTTP declarativo (OpenFeign) para comunicarse con notification-service.
 * Envía solicitudes de confirmación al notification-service vía Eureka.
 */
@FeignClient(name = "notification-service")
public interface NotificationClient {

    /**
     * Solicita que notification-service registre y envíe la confirmación por WhatsApp.
     *
     * @param request Datos de la notificación a enviar
     * @return Respuesta con los datos de la notificación guardada
     */
    @PostMapping("/notifications")
    NotificationResponse sendNotification(@RequestBody CreateNotificationRequest request);
}
