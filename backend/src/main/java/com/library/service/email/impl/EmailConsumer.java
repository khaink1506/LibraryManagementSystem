package com.library.service.email.impl;

import com.library.config.RabbitConfig;
import com.library.dto.event.EmailMessage;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;

/**
 * Sends queued emails over SMTP. An exception (SMTP down, address refused) makes the listener retry with backoff;
 * after the last attempt the message goes to the dead-letter queue (see RabbitConfig).
 */
@Component
public class EmailConsumer {

	private final JavaMailSender mailSender;
	private final String from;

	public EmailConsumer(JavaMailSender mailSender, @Value("${app.mail.from}") String from) {
		this.mailSender = mailSender;
		this.from = from;
	}

	@RabbitListener(queues = RabbitConfig.EMAIL_QUEUE)
	public void handle(EmailMessage message) {
		SimpleMailMessage mail = new SimpleMailMessage();
		mail.setFrom(from);
		mail.setTo(message.to());
		mail.setSubject(message.subject());
		mail.setText(message.body());
		mailSender.send(mail);
	}

}
