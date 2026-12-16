package com.library.service.email;

import com.library.dto.event.EmailMessage;

public interface EmailService {

	/**
	 * Queues the email. Inside a transaction it is published only after the commit, so a rolled-back action never
	 * sends one. Never throws: a broker failure is logged and the email is lost (at most once).
	 */
	void send(EmailMessage message);

}
