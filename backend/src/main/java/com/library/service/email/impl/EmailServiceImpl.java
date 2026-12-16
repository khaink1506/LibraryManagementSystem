package com.library.service.email.impl;

import com.library.config.RabbitConfig;
import com.library.dto.event.EmailMessage;
import com.library.service.email.EmailService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

@Slf4j
@Service
@RequiredArgsConstructor
public class EmailServiceImpl implements EmailService {

	private final RabbitTemplate rabbit;

	@Override
	public void send(EmailMessage message) {
		if (TransactionSynchronizationManager.isSynchronizationActive()) {
			TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
				@Override
				public void afterCommit() {
					publish(message);
				}
			});
		}
		else {
			publish(message);
		}
	}

	private void publish(EmailMessage message) {
		try {
			rabbit.convertAndSend(RabbitConfig.EMAIL_EXCHANGE, RabbitConfig.EMAIL_QUEUE, message);
		}
		catch (AmqpException ex) {
			// the subject only: the address is personal data and does not belong in logs
			log.error("Could not queue the email \"{}\"", message.subject(), ex);
		}
	}

}
