package com.sistema.citas.notification;

import java.util.HashMap;
import java.util.Map;

import org.springframework.http.HttpStatus;
import org.springframework.http.HttpStatusCode;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

/**
 * Manejador global de excepciones para notification-service.
 */
@RestControllerAdvice
public class GlobalExceptionHandler {

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> handleValidationExceptions(MethodArgumentNotValidException ex) {
        Map<String, String> errors = new HashMap<>();

        for (FieldError error : ex.getBindingResult().getFieldErrors()) {
            errors.put(error.getField(), error.getDefaultMessage());
        }

        Map<String, Object> response = new HashMap<>();
        response.put("status", HttpStatus.BAD_REQUEST.value());
        response.put("error", "Bad Request");
        response.put("message", "Error de validación en los campos enviados");
        response.put("errors", errors);

        return ResponseEntity.badRequest().body(response);
    }

    /**
     * Expone el motivo de las ResponseStatusException (por ejemplo 404) en el campo
     * "message", para que los clientes puedan mostrar el error real.
     */
    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<Map<String, Object>> handleResponseStatusException(ResponseStatusException ex) {
        HttpStatusCode statusCode = ex.getStatusCode();
        HttpStatus resolved = HttpStatus.resolve(statusCode.value());

        Map<String, Object> response = new HashMap<>();
        response.put("status", statusCode.value());
        response.put("error", resolved != null ? resolved.getReasonPhrase() : "Error");
        response.put("message", ex.getReason() != null ? ex.getReason() : "No se pudo procesar la solicitud");

        return ResponseEntity.status(statusCode).body(response);
    }
}
