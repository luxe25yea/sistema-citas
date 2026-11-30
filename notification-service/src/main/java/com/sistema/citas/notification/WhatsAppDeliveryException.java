package com.sistema.citas.notification;

public class WhatsAppDeliveryException extends RuntimeException {

    private static final long serialVersionUID = 1L;

    public WhatsAppDeliveryException(String message) {
        super(message);
    }

    public WhatsAppDeliveryException(String message, Throwable cause) {
        super(message, cause);
    }
}
