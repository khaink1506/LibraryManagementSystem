package com.library.wishlist;

import java.util.List;

import com.library.wishlist.dto.NotifyRequest;
import com.library.wishlist.dto.WishlistEntry;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/me/wishlist")
public class WishlistController {

	private final WishlistService wishlistService;

	public WishlistController(WishlistService wishlistService) {
		this.wishlistService = wishlistService;
	}

	@GetMapping
	List<WishlistEntry> list(@AuthenticationPrincipal Jwt jwt) {
		return wishlistService.list(Long.valueOf(jwt.getSubject()));
	}

	@DeleteMapping
	@ResponseStatus(HttpStatus.NO_CONTENT)
	void clear(@AuthenticationPrincipal Jwt jwt) {
		wishlistService.clear(Long.valueOf(jwt.getSubject()));
	}

	// "Báo khi có sách" on/off for a book already in the wishlist
	@PutMapping("/{bookId}/notify")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	void setNotify(@AuthenticationPrincipal Jwt jwt, @PathVariable Long bookId, @Valid @RequestBody NotifyRequest request) {
		wishlistService.setNotify(Long.valueOf(jwt.getSubject()), bookId, request.enabled());
	}

	@PutMapping("/{bookId}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	void add(@AuthenticationPrincipal Jwt jwt, @PathVariable Long bookId) {
		wishlistService.add(Long.valueOf(jwt.getSubject()), bookId);
	}

	@DeleteMapping("/{bookId}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	void remove(@AuthenticationPrincipal Jwt jwt, @PathVariable Long bookId) {
		wishlistService.remove(Long.valueOf(jwt.getSubject()), bookId);
	}

}
