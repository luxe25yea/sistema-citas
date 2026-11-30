package com.sistema.citas.notification;

import org.springframework.boot.context.properties.ConfigurationProperties;

@ConfigurationProperties(prefix = "whatsapp.meta")
public class WhatsAppMetaProperties {

    private String accessToken = "";
    private String phoneNumberId = "";
    private String graphApiVersion = "";
    private String templateName = "";
    private String languageCode = "es_MX";

    public String getAccessToken() {
        return accessToken;
    }

    public void setAccessToken(String accessToken) {
        this.accessToken = accessToken;
    }

    public String getPhoneNumberId() {
        return phoneNumberId;
    }

    public void setPhoneNumberId(String phoneNumberId) {
        this.phoneNumberId = phoneNumberId;
    }

    public String getGraphApiVersion() {
        return graphApiVersion;
    }

    public void setGraphApiVersion(String graphApiVersion) {
        this.graphApiVersion = graphApiVersion;
    }

    public String getTemplateName() {
        return templateName;
    }

    public void setTemplateName(String templateName) {
        this.templateName = templateName;
    }

    public String getLanguageCode() {
        return languageCode;
    }

    public void setLanguageCode(String languageCode) {
        this.languageCode = languageCode;
    }

    public boolean isConfigured() {
        return isSet(accessToken)
                && isSet(phoneNumberId)
                && isSet(graphApiVersion)
                && isSet(templateName)
                && isSet(languageCode);
    }

    private boolean isSet(String value) {
        return value != null && !value.isBlank();
    }
}
