package com.sistema.citas.notification;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.web.client.RestClient;

@Configuration
public class WhatsAppClientConfiguration {

    @Bean
    RestClient.Builder whatsAppRestClientBuilder() {
        return RestClient.builder();
    }
}
