package com.library.controller.book;

import java.util.List;

import com.library.dto.request.book.NotifyRequest;
import com.library.dto.response.common.ApiResponse;
import com.library.dto.response.book.WishlistEntry;
import com.library.service.book.WishlistService;
import jakarta.validation.Valid;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/me/wishlist")
public class WishlistController {

	private final WishlistService wishlistService;

	public WishlistController(WishlistService wishlistService) {
		this.wishlistService = wishlistService;
	}

	@GetMapping
	ApiResponse<List<WishlistEntry>> list(@AuthenticationPrincipal Long userId) {
		return ApiResponse.ok(wishlistService.list(userId));
	}

	@DeleteMapping
	ApiResponse<Void> clear(@AuthenticationPrincipal Long userId) {
		wishlistService.clear(userId);
		return ApiResponse.ok();
	}

	// "Báo khi có sách" on/off for a book already in the wishlist
	@PutMapping("/{bookId}/notify")
	ApiResponse<Void> setNotify(@AuthenticationPrincipal Long userId, @PathVariable Long bookId, @Valid @RequestBody NotifyRequest request) {
		wishlistService.setNotify(userId, bookId, request.getEnabled());
		return ApiResponse.ok();
	}

	@PutMapping("/{bookId}")
	ApiResponse<Void> add(@AuthenticationPrincipal Long userId, @PathVariable Long bookId) {
		wishlistService.add(userId, bookId);
		return ApiResponse.ok();
	}

	@DeleteMapping("/{bookId}")
	ApiResponse<Void> remove(@AuthenticationPrincipal Long userId, @PathVariable Long bookId) {
		wishlistService.remove(userId, bookId);
		return ApiResponse.ok();
	}

}
