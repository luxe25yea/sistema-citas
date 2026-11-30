package com.sistema.citas.notification;

import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Locale;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;

@Service
public class NotificationService {

    private static final DateTimeFormatter APPOINTMENT_FORMAT =
            DateTimeFormatter.ofPattern("dd/MM/yyyy 'a las' HH:mm", Locale.forLanguageTag("es-MX"));

    private final NotificationRepository notificationRepository;
    private final WhatsAppSender whatsAppSender;

    public NotificationService(NotificationRepository notificationRepository, WhatsAppSender whatsAppSender) {
        this.notificationRepository = notificationRepository;
        this.whatsAppSender = whatsAppSender;
    }

    public List<Notification> findAll(Long patientId, Long appointmentId) {
        if (patientId != null) {
            return notificationRepository.findByPatientId(patientId);
        }
        if (appointmentId != null) {
            return notificationRepository.findByAppointmentId(appointmentId);
        }
        return notificationRepository.findAll();
    }

    public Notification findById(Long id) {
        return notificationRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(
                        HttpStatus.NOT_FOUND,
                        "No existe una notificación con id " + id));
    }

    public Notification create(CreateNotificationRequest request) {
        String appointmentDateTime = APPOINTMENT_FORMAT.format(request.appointmentDateTime());
        String message = String.format(
                "Su cita con %s está confirmada para el %s.",
                request.doctorName(),
                appointmentDateTime);

        Notification notification = new Notification(
                request.appointmentId(),
                request.patientId(),
                request.recipientEmail(),
                request.recipientPhone(),
                message);
        Notification saved = notificationRepository.save(notification);

        if (!Boolean.TRUE.equals(request.whatsappOptIn())) {
            saved.setStatus(NotificationStatus.SKIPPED);
            saved.setDeliveryError("El paciente no autorizó recibir confirmaciones por WhatsApp.");
            return notificationRepository.save(saved);
        }

        try {
            saved.setProviderMessageId(whatsAppSender.sendConfirmation(
                    request.recipientPhone(),
                    request.doctorName(),
                    appointmentDateTime));
            saved.setStatus(NotificationStatus.SENT);
        } catch (WhatsAppDeliveryException e) {
            saved.setStatus(NotificationStatus.FAILED);
            saved.setDeliveryError(e.getMessage());
        }

        return notificationRepository.save(saved);
    }
}
