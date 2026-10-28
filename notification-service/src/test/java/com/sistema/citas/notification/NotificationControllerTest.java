package com.sistema.citas.notification;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.greaterThan;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.notNullValue;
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

    @Test
    void shouldFindAllNotifications() throws Exception {
        mockMvc.perform(get("/notifications"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThan(0))));
    }

    @Test
    void shouldFindNotificationById() throws Exception {
        mockMvc.perform(get("/notifications/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id", is(1)))
                .andExpect(jsonPath("$.recipientEmail", is("carlos.mendoza@ejemplo.com")));
    }

    @Test
    void shouldFilterNotificationsByPatientId() throws Exception {
        mockMvc.perform(get("/notifications?patientId=1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThan(0))))
                .andExpect(jsonPath("$[0].patientId", is(1)));
    }

    @Test
    void shouldReturn404WhenNotificationNotFound() throws Exception {
        mockMvc.perform(get("/notifications/9999"))
                .andExpect(status().isNotFound());
    }

    @Test
    void shouldCreateNotificationSuccessfully() throws Exception {
        String newNotificationJson = """
                {
                    "appointmentId": 10,
                    "patientId": 3,
                    "recipientEmail": "paciente.nuevo@ejemplo.com",
                    "message": "Su cita ha sido confirmada con éxito"
                }
                """;

        mockMvc.perform(post("/notifications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(newNotificationJson))
                .andExpect(status().isCreated())
                .andExpect(header().exists("Location"))
                .andExpect(jsonPath("$.id", notNullValue()))
                .andExpect(jsonPath("$.recipientEmail", is("paciente.nuevo@ejemplo.com")))
                .andExpect(jsonPath("$.status", is("SENT")));
    }

    @Test
    void shouldReturn400WhenValidationFails() throws Exception {
        String invalidJson = """
                {
                    "appointmentId": null,
                    "patientId": null,
                    "recipientEmail": "correo-invalido",
                    "message": ""
                }
                """;

        mockMvc.perform(post("/notifications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invalidJson))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.appointmentId", notNullValue()))
                .andExpect(jsonPath("$.errors.patientId", notNullValue()))
                .andExpect(jsonPath("$.errors.recipientEmail", notNullValue()))
                .andExpect(jsonPath("$.errors.message", notNullValue()));
    }
}
