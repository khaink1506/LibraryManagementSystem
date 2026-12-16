package com.library.dto.event;

/** One plain-text email, as it travels through the RabbitMQ email queue (JSON). */
public record EmailMessage(String to, String subject, String body) {
}
