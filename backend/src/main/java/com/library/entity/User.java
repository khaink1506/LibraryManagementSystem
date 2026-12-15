package com.library.entity;

import java.time.Instant;

import com.library.enums.Role;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

@Entity
@Table(name = "users")
public class User {

	@Id
	@GeneratedValue(strategy = GenerationType.IDENTITY)
	private Long id;

	@Column(nullable = false)
	private String email;

	// null for accounts that only sign in with Google
	private String passwordHash;

	@Column(nullable = false)
	private String fullName;

	private String phone;

	private String address;

	private String avatarFile;

	@Column(nullable = false)
	private boolean notifyDueReminders = true;

	@Column(nullable = false)
	private boolean notifyReservationReady = true;

	@Enumerated(EnumType.STRING)
	@Column(nullable = false)
	private Role role;

	private String googleSub;

	@Column(nullable = false)
	private boolean enabled;

	@CreationTimestamp
	@Column(nullable = false, updatable = false)
	private Instant createdAt;

	@UpdateTimestamp
	@Column(nullable = false)
	private Instant updatedAt;

	protected User() {
		// required by JPA
	}

	public User(String email, String passwordHash, String fullName, Role role) {
		this.email = email;
		this.passwordHash = passwordHash;
		this.fullName = fullName;
		this.role = role;
		this.enabled = true;
	}

	public void updateProfile(String fullName, String phone, String address) {
		this.fullName = fullName;
		this.phone = phone;
		this.address = address;
	}

	public void changePassword(String passwordHash) {
		this.passwordHash = passwordHash;
	}

	public void setAvatarFile(String avatarFile) {
		this.avatarFile = avatarFile;
	}

	public void setNotifications(boolean dueReminders, boolean reservationReady) {
		this.notifyDueReminders = dueReminders;
		this.notifyReservationReady = reservationReady;
	}

	public String getAddress() {
		return address;
	}

	public String getAvatarFile() {
		return avatarFile;
	}

	public boolean isNotifyDueReminders() {
		return notifyDueReminders;
	}

	public boolean isNotifyReservationReady() {
		return notifyReservationReady;
	}

	public void setPhone(String phone) {
		this.phone = phone;
	}

	/** false = blocked: login and token refresh are refused (AuthService, RefreshTokenService) and nothing can be lent. */
	public void setEnabled(boolean enabled) {
		this.enabled = enabled;
	}

	public void changeRole(Role role) {
		this.role = role;
	}

	public Long getId() {
		return id;
	}

	public String getEmail() {
		return email;
	}

	public String getPasswordHash() {
		return passwordHash;
	}

	public String getFullName() {
		return fullName;
	}

	public String getPhone() {
		return phone;
	}

	public Role getRole() {
		return role;
	}

	public String getGoogleSub() {
		return googleSub;
	}

	public boolean isEnabled() {
		return enabled;
	}

	public Instant getCreatedAt() {
		return createdAt;
	}

	public Instant getUpdatedAt() {
		return updatedAt;
	}

}
