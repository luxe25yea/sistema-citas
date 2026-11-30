package com.sistema.citas.notification;

import org.junit.jupiter.api.Test;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;
import static org.springframework.http.HttpMethod.POST;

class WhatsAppCloudApiSenderTest {

    @Test
    void sendsApprovedTemplateWithPhoneAndAppointmentParameters() {
        RestClient.Builder builder = RestClient.builder();
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        WhatsAppMetaProperties properties = configuredProperties();
        WhatsAppCloudApiSender sender = new WhatsAppCloudApiSender(builder, properties);

        server.expect(requestTo("https://graph.facebook.com/v25.0/123456/messages"))
                .andExpect(method(POST))
                .andExpect(header("Authorization", "Bearer test-token"))
                .andExpect(content().json("""
                        {
                          "messaging_product": "whatsapp",
                          "recipient_type": "individual",
                          "to": "525555550101",
                          "type": "template",
                          "template": {
                            "name": "appointment_confirmation",
                            "language": {"code": "es_MX"},
                            "components": [{
                              "type": "body",
                              "parameters": [
                                {"type": "text", "text": "Dra. Laura Sanchez"},
                                {"type": "text", "text": "28/11/2026 a las 09:00"}
                              ]
                            }]
                          }
                        }
                        """))
                .andRespond(withSuccess("""
                        {
                          "messaging_product": "whatsapp",
                          "contacts": [{"input": "525555550101", "wa_id": "525555550101"}],
                          "messages": [{"id": "wamid.test", "message_status": "accepted"}]
                        }
                        """, MediaType.APPLICATION_JSON));

        assertEquals(
                "wamid.test",
                sender.sendConfirmation("+52 55 5555 0101", "Dra. Laura Sanchez", "28/11/2026 a las 09:00"));
        server.verify();
    }

    @Test
    void refusesToSendWhenMetaConfigurationIsMissing() {
        WhatsAppCloudApiSender sender = new WhatsAppCloudApiSender(
                RestClient.builder(),
                new WhatsAppMetaProperties());

        assertThrows(
                WhatsAppDeliveryException.class,
                () -> sender.sendConfirmation("+52 55 5555 0101", "Dra. Laura Sanchez", "28/11/2026 a las 09:00"));
    }

    private WhatsAppMetaProperties configuredProperties() {
        WhatsAppMetaProperties properties = new WhatsAppMetaProperties();
        properties.setAccessToken("test-token");
        properties.setPhoneNumberId("123456");
        properties.setGraphApiVersion("v25.0");
        properties.setTemplateName("appointment_confirmation");
        properties.setLanguageCode("es_MX");
        return properties;
    }
}
