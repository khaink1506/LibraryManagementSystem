package com.library.user;

import com.library.common.PageResponse;
import com.library.common.error.BusinessException;
import com.library.common.error.ErrorCode;
import com.library.loan.LoanRepository;
import com.library.loan.LoanStatus;
import com.library.common.ImageStorage;
import com.library.review.ReviewRepository;
import com.library.user.dto.MeStats;
import com.library.user.dto.NotificationSettings;
import com.library.user.dto.ProfileRequest;
import com.library.user.dto.UserResponse;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserService {

	private final UserRepository users;
	private final LoanRepository loans;
	private final ReviewRepository reviews;
	private final ImageStorage images;

	public UserService(UserRepository users, LoanRepository loans, ReviewRepository reviews, ImageStorage images) {
		this.users = users;
		this.loans = loans;
		this.reviews = reviews;
		this.images = images;
	}

	@Transactional
	public UserResponse updateProfile(Long userId, ProfileRequest request) {
		User user = find(userId);
		user.updateProfile(request.fullName(), request.phone(), request.address());
		return UserMapper.toResponse(user);
	}

	@Transactional
	public UserResponse updateNotifications(Long userId, NotificationSettings settings) {
		User user = find(userId);
		user.setNotifications(settings.dueReminders(), settings.reservationReady());
		return UserMapper.toResponse(user);
	}

	/** Stores the new picture first, then points the account at it and removes the old file. */
	@Transactional
	public UserResponse changeAvatar(Long userId, byte[] bytes) {
		User user = find(userId);
		String previous = user.getAvatarFile();
		user.setAvatarFile(images.save(ImageStorage.Folder.AVATARS, bytes));
		users.flush();
		images.delete(ImageStorage.Folder.AVATARS, previous);
		return UserMapper.toResponse(user);
	}

	@Transactional(readOnly = true)
	public MeStats stats(Long userId) {
		return new MeStats(loans.countByUserIdAndStatus(userId, LoanStatus.RETURNED), reviews.countByUserId(userId));
	}

	private User find(Long userId) {
		return users.findById(userId).orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
	}

	public UserResponse getById(Long id) {
		return users.findById(id).map(UserMapper::toResponse).orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
	}

	@Transactional(readOnly = true)
	public PageResponse<UserResponse> search(String q, Pageable pageable) {
		String text = q == null ? "" : q.strip();
		return PageResponse.from(users.findByEmailContainingIgnoreCaseOrFullNameContainingIgnoreCase(text, text, pageable)
			.map(UserMapper::toResponse));
	}

	/**
	 * An admin cannot change their own role, so the acting admin always remains: the last ADMIN can never be demoted.
	 * The new role reaches the user's token on the next refresh (at most one access-token lifetime later).
	 */
	@Transactional
	public UserResponse changeRole(Long userId, Role role, Long actingUserId) {
		if (userId.equals(actingUserId)) {
			throw new BusinessException(ErrorCode.CANNOT_CHANGE_OWN_ROLE);
		}
		User user = users.findById(userId).orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
		user.changeRole(role);
		return UserMapper.toResponse(user);
	}

}
