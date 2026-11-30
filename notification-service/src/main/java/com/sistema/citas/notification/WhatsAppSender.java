package com.sistema.citas.notification;

public interface WhatsAppSender {

    String sendConfirmation(String recipientPhone, String doctorName, String appointmentDateTime);
}
