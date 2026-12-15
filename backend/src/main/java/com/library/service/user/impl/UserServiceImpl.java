package com.library.service.user.impl;

import com.library.dto.request.user.NotificationSettings;
import com.library.dto.request.user.ProfileRequest;
import com.library.dto.response.user.MeStats;
import com.library.dto.response.common.PageResponse;
import com.library.dto.response.user.UserResponse;
import com.library.entity.User;
import com.library.enums.ImageFolder;
import com.library.enums.LoanStatus;
import com.library.enums.Role;
import com.library.exception.BusinessException;
import com.library.exception.ErrorCode;
import com.library.repository.loan.LoanRepository;
import com.library.repository.review.ReviewRepository;
import com.library.repository.user.UserRepository;
import com.library.service.common.ImageStorage;
import com.library.service.user.UserService;
import org.modelmapper.ModelMapper;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class UserServiceImpl implements UserService {

	private final ModelMapper modelMapper;

	private final UserRepository users;
	private final LoanRepository loans;
	private final ReviewRepository reviews;
	private final ImageStorage images;

	public UserServiceImpl(UserRepository users, LoanRepository loans, ReviewRepository reviews, ImageStorage images, ModelMapper modelMapper) {
		this.modelMapper = modelMapper;
		this.users = users;
		this.loans = loans;
		this.reviews = reviews;
		this.images = images;
	}

	@Transactional
	@Override
	public UserResponse updateProfile(Long userId, ProfileRequest request) {
		User user = find(userId);
		user.updateProfile(request.getFullName(), request.getPhone(), request.getAddress());
		return modelMapper.map(user, UserResponse.class);
	}

	@Transactional
	@Override
	public UserResponse updateNotifications(Long userId, NotificationSettings settings) {
		User user = find(userId);
		user.setNotifications(settings.getDueReminders(), settings.getReservationReady());
		return modelMapper.map(user, UserResponse.class);
	}

	/** Stores the new picture first, then points the account at it and removes the old file. */
	@Transactional
	@Override
	public UserResponse changeAvatar(Long userId, byte[] bytes) {
		User user = find(userId);
		String previous = user.getAvatarFile();
		user.setAvatarFile(images.save(ImageFolder.AVATARS, bytes));
		users.flush();
		images.delete(ImageFolder.AVATARS, previous);
		return modelMapper.map(user, UserResponse.class);
	}

	@Transactional(readOnly = true)
	@Override
	public MeStats stats(Long userId) {
		return new MeStats(loans.countByUserIdAndStatus(userId, LoanStatus.RETURNED), reviews.countByUserId(userId));
	}

	private User find(Long userId) {
		return users.findById(userId).orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
	}

	@Override
	public UserResponse getById(Long id) {
		return users.findById(id).map(u -> modelMapper.map(u, UserResponse.class)).orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
	}

	@Transactional(readOnly = true)
	@Override
	public PageResponse<UserResponse> search(String q, Pageable pageable) {
		String text = q == null ? "" : q.strip();
		return PageResponse.from(users.findByEmailContainingIgnoreCaseOrFullNameContainingIgnoreCase(text, text, pageable)
			.map(u -> modelMapper.map(u, UserResponse.class)));
	}

	/**
	 * An admin cannot change their own role, so the acting admin always remains: the last ADMIN can never be demoted.
	 * The new role reaches the user's token on the next refresh (at most one access-token lifetime later).
	 */
	@Transactional
	@Override
	public UserResponse changeRole(Long userId, Role role, Long actingUserId) {
		if (userId.equals(actingUserId)) {
			throw new BusinessException(ErrorCode.CANNOT_CHANGE_OWN_ROLE);
		}
		User user = users.findById(userId).orElseThrow(() -> new BusinessException(ErrorCode.RESOURCE_NOT_FOUND));
		user.changeRole(role);
		return modelMapper.map(user, UserResponse.class);
	}

}
