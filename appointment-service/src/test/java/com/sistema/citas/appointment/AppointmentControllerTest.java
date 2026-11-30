package com.sistema.citas.appointment;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.Collections;
import java.util.concurrent.atomic.AtomicInteger;

import org.mockito.ArgumentCaptor;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import com.sistema.citas.appointment.client.NotificationClient;
import com.sistema.citas.appointment.client.CreateNotificationRequest;
import com.sistema.citas.appointment.client.PatientClient;
import com.sistema.citas.appointment.client.PatientResponse;

import feign.FeignException;
import feign.Request;
import feign.Response;

import static org.hamcrest.Matchers.greaterThan;
import static org.hamcrest.Matchers.hasSize;
import static org.hamcrest.Matchers.is;
import static org.hamcrest.Matchers.notNullValue;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class AppointmentControllerTest {

    private static final AtomicInteger FUTURE_APPOINTMENT_OFFSET = new AtomicInteger();

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private AppointmentRepository appointmentRepository;

    @MockitoBean
    private PatientClient patientClient;

    @MockitoBean
    private NotificationClient notificationClient;

    @BeforeEach
    void setUp() {
        // Por defecto, simula que el paciente existe para permitir pruebas de conflicto y creación
        when(patientClient.findById(anyLong()))
                .thenAnswer(invocation -> new PatientResponse(
                        invocation.getArgument(0),
                        "Carlos",
                        "Mendoza",
                        "carlos@test.com",
                        "+52 55 5555 0101"));
    }

    @Test
    void shouldFindAllAppointments() throws Exception {
        mockMvc.perform(get("/appointments"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThan(0))));
    }

    @Test
    void shouldFindAppointmentById() throws Exception {
        mockMvc.perform(get("/appointments/1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id", is(1)))
                .andExpect(jsonPath("$.doctorName", is("Dra. Maria Lopez")));
    }

    @Test
    void shouldFilterAppointmentsByPatientId() throws Exception {
        mockMvc.perform(get("/appointments?patientId=1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$", hasSize(greaterThan(0))))
                .andExpect(jsonPath("$[0].patientId", is(1)));
    }

    @Test
    void shouldReturn404WhenAppointmentNotFound() throws Exception {
        mockMvc.perform(get("/appointments/9999"))
                .andExpect(status().isNotFound());
    }

    @Test
    void shouldCreateAppointmentSuccessfully() throws Exception {
        LocalDateTime appointmentDateTime = futureAppointmentDateTime();
        String newAppointmentJson = """
                {
                    "patientId": 3,
                    "doctorName": "Dra. Laura Sanchez",
                    "dateTime": "%s",
                    "reason": "Consulta oftalmológica",
                    "whatsappOptIn": true
                }
                """.formatted(appointmentDateTime);

        mockMvc.perform(post("/appointments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(newAppointmentJson))
                .andExpect(status().isCreated())
                .andExpect(header().exists("Location"))
                .andExpect(jsonPath("$.id", notNullValue()))
                .andExpect(jsonPath("$.patientId", is(3)))
                .andExpect(jsonPath("$.doctorName", is("Dra. Laura Sanchez")))
                .andExpect(jsonPath("$.status", is("CONFIRMED")));

        ArgumentCaptor<CreateNotificationRequest> notificationRequest =
                ArgumentCaptor.forClass(CreateNotificationRequest.class);
        verify(notificationClient).sendNotification(notificationRequest.capture());
        assertEquals(3L, notificationRequest.getValue().patientId());
        assertEquals("+52 55 5555 0101", notificationRequest.getValue().recipientPhone());
        assertEquals("Dra. Laura Sanchez", notificationRequest.getValue().doctorName());
        assertEquals(appointmentDateTime, notificationRequest.getValue().appointmentDateTime());
        assertEquals(true, notificationRequest.getValue().whatsappOptIn());
    }

    @Test
    void shouldKeepAppointmentWhenNotificationServiceIsUnavailable() throws Exception {
        Request request = Request.create(
                Request.HttpMethod.POST,
                "/notifications",
                Collections.emptyMap(),
                null,
                StandardCharsets.UTF_8,
                null);
        FeignException unavailable = FeignException.errorStatus(
                "NotificationClient#sendNotification",
                Response.builder()
                        .request(request)
                        .status(503)
                        .reason("Service Unavailable")
                        .headers(Collections.emptyMap())
                        .build());
        when(notificationClient.sendNotification(any())).thenThrow(unavailable);

        String appointmentJson = """
                {
                    "patientId": 3,
                    "doctorName": "Dra. Mariana Rios",
                    "dateTime": "%s",
                    "reason": "Consulta de prueba",
                    "whatsappOptIn": true
                }
                """.formatted(futureAppointmentDateTime());

        mockMvc.perform(post("/appointments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(appointmentJson))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status", is("CONFIRMED")));
    }

    @Test
    void shouldReturn409WhenDoctorHasConflict() throws Exception {
        LocalDateTime appointmentDateTime = futureAppointmentDateTime();
        appointmentRepository.save(new Appointment(
                2L,
                "Dra. Maria Lopez",
                appointmentDateTime,
                "Cita de prueba"));
        String conflictJson = """
                {
                    "patientId": 3,
                    "doctorName": "Dra. Maria Lopez",
                    "dateTime": "%s",
                    "reason": "Intento de cita en horario ocupado del médico"
                }
                """.formatted(appointmentDateTime);

        mockMvc.perform(post("/appointments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(conflictJson))
                .andExpect(status().isConflict());
    }

    @Test
    void shouldReturn409WhenPatientHasConflict() throws Exception {
        LocalDateTime appointmentDateTime = futureAppointmentDateTime();
        appointmentRepository.save(new Appointment(
                1L,
                "Dr. Otro Medico",
                appointmentDateTime,
                "Cita de prueba"));
        String conflictJson = """
                {
                    "patientId": 1,
                    "doctorName": "Dr. Otro Medico",
                    "dateTime": "%s",
                    "reason": "Intento de cita en horario ocupado del paciente"
                }
                """.formatted(appointmentDateTime);

        mockMvc.perform(post("/appointments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(conflictJson))
                .andExpect(status().isConflict());
    }

    @Test
    void shouldReturn400WhenValidationFails() throws Exception {
        String invalidJson = """
                {
                    "patientId": null,
                    "doctorName": "",
                    "dateTime": "2020-01-01T10:00:00",
                    "reason": ""
                }
                """;

        mockMvc.perform(post("/appointments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(invalidJson))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.patientId", notNullValue()))
                .andExpect(jsonPath("$.errors.doctorName", notNullValue()))
                .andExpect(jsonPath("$.errors.dateTime", notNullValue()))
                .andExpect(jsonPath("$.errors.reason", notNullValue()));
    }

    @Test
    void shouldReturn404WhenPatientDoesNotExist() throws Exception {
        // Simula que patient-service responde 404 Not Found para patientId 999
        when(patientClient.findById(999L)).thenThrow(
                new FeignException.NotFound(
                        "Patient not found",
                        Request.create(Request.HttpMethod.GET, "/patients/999", Collections.emptyMap(), null, StandardCharsets.UTF_8, null),
                        null,
                        null
                )
        );

        LocalDateTime appointmentDateTime = futureAppointmentDateTime();
        String nonexistentPatientJson = """
                {
                    "patientId": 999,
                    "doctorName": "Dra. Laura Sanchez",
                    "dateTime": "%s",
                    "reason": "Consulta con paciente inexistente"
                }
                """.formatted(appointmentDateTime);

        mockMvc.perform(post("/appointments")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(nonexistentPatientJson))
                .andExpect(status().isNotFound());
    }

    private LocalDateTime futureAppointmentDateTime() {
        return LocalDateTime.now()
                .plusDays(30)
                .withHour(9)
                .withMinute(0)
                .withSecond(0)
                .withNano(0)
                .plusSeconds(FUTURE_APPOINTMENT_OFFSET.getAndIncrement());
    }
}
