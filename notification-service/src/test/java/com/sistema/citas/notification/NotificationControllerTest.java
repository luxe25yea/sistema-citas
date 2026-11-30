package com.sistema.citas.notification;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.notNullValue;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class NotificationControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private NotificationRepository notificationRepository;

    @MockitoBean
    private WhatsAppSender whatsAppSender;

    @BeforeEach
    void setUp() {
        notificationRepository.deleteAll();
        when(whatsAppSender.sendConfirmation(anyString(), anyString(), anyString()))
                .thenReturn("wamid.test");
    }

    @Test
    void shouldCreateAndSendWhatsAppNotification() throws Exception {
        mockMvc.perform(post("/notifications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validNotificationJson()))
                .andExpect(status().isCreated())
                .andExpect(header().exists("Location"))
                .andExpect(jsonPath("$.recipientPhone", is("+52 55 5555 0101")))
                .andExpect(jsonPath("$.channel", is("WHATSAPP")))
                .andExpect(jsonPath("$.message", is("Su cita con Dra. Laura Sanchez está confirmada para el 28/11/2026 a las 09:00.")))
                .andExpect(jsonPath("$.providerMessageId", is("wamid.test")))
                .andExpect(jsonPath("$.status", is("SENT")));

        verify(whatsAppSender).sendConfirmation(
                "+52 55 5555 0101",
                "Dra. Laura Sanchez",
                "28/11/2026 a las 09:00");
    }

    @Test
    void shouldListCreatedNotifications() throws Exception {
        mockMvc.perform(post("/notifications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validNotificationJson()))
                .andExpect(status().isCreated());

        mockMvc.perform(get("/notifications"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(1)));
    }

    @Test
    void shouldRecordWhatsAppFailureWithoutFailingNotificationRequest() throws Exception {
        doThrow(new WhatsAppDeliveryException("WhatsApp no está configurado."))
                .when(whatsAppSender)
                .sendConfirmation(anyString(), anyString(), anyString());

        mockMvc.perform(post("/notifications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validNotificationJson()))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status", is("FAILED")))
                .andExpect(jsonPath("$.deliveryError", is("WhatsApp no está configurado.")));
    }

    @Test
    void shouldSkipWhatsAppWhenPatientHasNotConsented() throws Exception {
        String requestWithoutConsent = validNotificationJson().replace("\"whatsappOptIn\": true", "\"whatsappOptIn\": false");

        mockMvc.perform(post("/notifications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(requestWithoutConsent))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status", is("SKIPPED")))
                .andExpect(jsonPath("$.deliveryError", is("El paciente no autorizó recibir confirmaciones por WhatsApp.")));

        verify(whatsAppSender, never()).sendConfirmation(anyString(), anyString(), anyString());
    }

    @Test
    void shouldFindNotificationByIdAndFilterByPatient() throws Exception {
        String response = mockMvc.perform(post("/notifications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(validNotificationJson()))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();
        long id = new com.fasterxml.jackson.databind.ObjectMapper()
                .readTree(response)
                .get("id")
                .asLong();

        mockMvc.perform(get("/notifications/{id}", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id", is((int) id)))
                .andExpect(jsonPath("$.status", is("SENT")));

        mockMvc.perform(get("/notifications?patientId=3"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].patientId", is(3)))
                .andExpect(jsonPath("$[0].recipientPhone", is("+52 55 5555 0101")));
    }

    @Test
    void shouldReturn404WhenNotificationNotFound() throws Exception {
        mockMvc.perform(get("/notifications/9999"))
                .andExpect(status().isNotFound());
    }

    @Test
    void shouldReturn400WhenRequiredWhatsAppFieldsAreMissing() throws Exception {
        String invalidJson = """
                {
                    "appointmentId": null,
                    "patientId": null,
                    "recipientEmail": "correo-invalido",
                    "recipientPhone": "",
                    "doctorName": "",
                    "appointmentDateTime": null
                }
                """;

        mockMvc.perform(post("/notifications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invalidJson))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.appointmentId", notNullValue()))
                .andExpect(jsonPath("$.errors.patientId", notNullValue()))
                .andExpect(jsonPath("$.errors.recipientEmail", notNullValue()))
                .andExpect(jsonPath("$.errors.recipientPhone", notNullValue()))
                .andExpect(jsonPath("$.errors.doctorName", notNullValue()))
                .andExpect(jsonPath("$.errors.appointmentDateTime", notNullValue()));
    }

    private String validNotificationJson() {
        return """
                {
                    "appointmentId": 10,
                    "patientId": 3,
                    "recipientEmail": "paciente.nuevo@ejemplo.com",
                    "recipientPhone": "+52 55 5555 0101",
                    "doctorName": "Dra. Laura Sanchez",
                    "appointmentDateTime": "2026-11-28T09:00:00",
                    "whatsappOptIn": true
                }
                """;
    }
}
