package com.library.config;

import java.nio.charset.StandardCharsets;
import java.util.Locale;

import com.library.entity.User;
import com.library.enums.Role;
import com.library.repository.user.UserRepository;
import com.library.service.membership.MembershipService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

/**
 * Creates the first ADMIN from ADMIN_EMAIL / ADMIN_PASSWORD, because self-registration only ever creates MEMBERs.
 * Does nothing once any ADMIN exists, so the env values can stay set without side effects.
 */
@Component
public class AdminBootstrap implements ApplicationRunner {

	private static final Logger log = LoggerFactory.getLogger(AdminBootstrap.class);

	private final UserRepository users;
	private final PasswordEncoder passwordEncoder;
	private final MembershipService membershipService;
	private final String email;
	private final String password;

	public AdminBootstrap(UserRepository users, PasswordEncoder passwordEncoder, MembershipService membershipService,
			@Value("${app.admin.email:}") String email, @Value("${app.admin.password:}") String password) {
		this.users = users;
		this.passwordEncoder = passwordEncoder;
		this.membershipService = membershipService;
		this.email = email.strip().toLowerCase(Locale.ROOT);
		this.password = password;
	}

	@Override
	@Transactional
	public void run(ApplicationArguments args) {
		if (users.existsByRole(Role.ADMIN)) {
			return;
		}
		if (email.isEmpty() || password.isEmpty()) {
			log.warn("No ADMIN account exists and ADMIN_EMAIL/ADMIN_PASSWORD are not set");
			return;
		}
		int passwordBytes = password.getBytes(StandardCharsets.UTF_8).length;
		if (password.length() < 8 || passwordBytes > 72) {
			throw new IllegalStateException("ADMIN_PASSWORD must be 8 characters to 72 bytes long");
		}
		users.findByEmail(email).ifPresentOrElse(existing -> {
			// the email already signed up as a member: promote it, keep its own password
			existing.changeRole(Role.ADMIN);
			log.info("Promoted existing user {} to ADMIN", email);
		}, () -> {
			User admin = users.save(new User(email, passwordEncoder.encode(password), "Administrator", Role.ADMIN));
			membershipService.assignDefaultPlan(admin.getId());
			log.info("Created initial ADMIN {}", email);
		});
	}

}
