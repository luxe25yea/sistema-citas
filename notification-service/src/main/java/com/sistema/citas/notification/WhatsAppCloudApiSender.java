package com.sistema.citas.notification;

import java.util.List;
import java.util.Map;

import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestClientResponseException;

@Component
public class WhatsAppCloudApiSender implements WhatsAppSender {

    private static final String GRAPH_API_BASE_URL = "https://graph.facebook.com";

    private final RestClient restClient;
    private final WhatsAppMetaProperties properties;

    public WhatsAppCloudApiSender(RestClient.Builder restClientBuilder, WhatsAppMetaProperties properties) {
        this.restClient = restClientBuilder.baseUrl(GRAPH_API_BASE_URL).build();
        this.properties = properties;
    }

    @Override
    public String sendConfirmation(String recipientPhone, String doctorName, String appointmentDateTime) {
        if (!properties.isConfigured()) {
            throw new WhatsAppDeliveryException("La integración de WhatsApp no está configurada.");
        }

        String recipient = normalizeRecipient(recipientPhone);
        Map<String, Object> payload = Map.of(
                "messaging_product", "whatsapp",
                "recipient_type", "individual",
                "to", recipient,
                "type", "template",
                "template", Map.of(
                        "name", properties.getTemplateName(),
                        "language", Map.of("code", properties.getLanguageCode()),
                        "components", List.of(Map.of(
                                "type", "body",
                                "parameters", List.of(
                                        Map.of("type", "text", "text", doctorName),
                                        Map.of("type", "text", "text", appointmentDateTime))))));

        WhatsAppMessageResponse response;
        try {
            response = restClient.post()
                    .uri("/{version}/{phoneNumberId}/messages",
                            properties.getGraphApiVersion(),
                            properties.getPhoneNumberId())
                    .headers(headers -> headers.setBearerAuth(properties.getAccessToken()))
                    .contentType(MediaType.APPLICATION_JSON)
                    .body(payload)
                    .retrieve()
                    .body(WhatsAppMessageResponse.class);
        } catch (RestClientResponseException e) {
            throw new WhatsAppDeliveryException(
                    "WhatsApp rechazó el mensaje (HTTP " + e.getStatusCode().value() + ").", e);
        } catch (RestClientException e) {
            throw new WhatsAppDeliveryException("No se pudo contactar a WhatsApp.", e);
        }

        if (response == null || response.messages() == null || response.messages().isEmpty()
                || response.messages().get(0).id() == null
                || response.messages().get(0).id().isBlank()) {
            throw new WhatsAppDeliveryException("WhatsApp no confirmó la aceptación del mensaje.");
        }
        return response.messages().get(0).id();
    }

    private String normalizeRecipient(String phone) {
        if (phone == null) {
            throw new WhatsAppDeliveryException("El teléfono del paciente debe incluir el código de país.");
        }

        String normalizedInput = phone.strip();
        if (!normalizedInput.startsWith("+") || !normalizedInput.matches("^\\+[0-9\\s().-]+$")) {
            throw new WhatsAppDeliveryException("El teléfono del paciente debe incluir el código de país.");
        }

        String digits = normalizedInput.replaceAll("\\D", "");
        if (digits.length() < 8 || digits.length() > 15) {
            throw new WhatsAppDeliveryException("El teléfono del paciente no tiene un formato internacional válido.");
        }
        return digits;
    }

    private record WhatsAppMessageResponse(List<WhatsAppMessage> messages) {
    }

    private record WhatsAppMessage(String id) {
    }
}
