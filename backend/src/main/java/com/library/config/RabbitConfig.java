package com.library.config;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.DirectExchange;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.QueueBuilder;
import org.springframework.amqp.support.converter.JacksonJsonMessageConverter;
import org.springframework.amqp.support.converter.MessageConverter;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/**
 * The email queue. A message that still fails after the listener's retries (spring.rabbitmq.listener.simple.retry) is
 * rejected without requeue, so RabbitMQ moves it to the dead-letter queue, where it can be inspected or moved back
 * from the management UI.
 */
@Configuration
public class RabbitConfig {

	public static final String EMAIL_EXCHANGE = "library.email";
	public static final String EMAIL_QUEUE = "library.email.send";
	public static final String EMAIL_DEAD_LETTER_EXCHANGE = "library.email.dlx";
	public static final String EMAIL_DEAD_LETTER_QUEUE = "library.email.dead";

	@Bean
	DirectExchange emailExchange() {
		return new DirectExchange(EMAIL_EXCHANGE);
	}

	@Bean
	Queue emailQueue() {
		return QueueBuilder.durable(EMAIL_QUEUE)
			.deadLetterExchange(EMAIL_DEAD_LETTER_EXCHANGE)
			.deadLetterRoutingKey(EMAIL_DEAD_LETTER_QUEUE)
			.build();
	}

	@Bean
	Binding emailBinding() {
		return BindingBuilder.bind(emailQueue()).to(emailExchange()).with(EMAIL_QUEUE);
	}

	@Bean
	DirectExchange emailDeadLetterExchange() {
		return new DirectExchange(EMAIL_DEAD_LETTER_EXCHANGE);
	}

	@Bean
	Queue emailDeadLetterQueue() {
		return QueueBuilder.durable(EMAIL_DEAD_LETTER_QUEUE).build();
	}

	@Bean
	Binding emailDeadLetterBinding() {
		return BindingBuilder.bind(emailDeadLetterQueue()).to(emailDeadLetterExchange()).with(EMAIL_DEAD_LETTER_QUEUE);
	}

	// picked up by Boot's RabbitTemplate and listener containers: messages are JSON, not Java serialization
	@Bean
	MessageConverter jsonMessageConverter() {
		return new JacksonJsonMessageConverter();
	}

}
