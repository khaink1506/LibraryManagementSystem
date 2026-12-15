package com.library.controller.book;

import java.io.IOException;
import java.util.List;
import java.util.Map;

import com.library.dto.request.book.BookRequest;
import com.library.dto.request.book.InventoryRequest;
import com.library.dto.response.book.AdminBookRow;
import com.library.dto.response.common.ApiResponse;
import com.library.dto.response.book.BookActivity;
import com.library.dto.response.book.BookResponse;
import com.library.dto.response.common.PageResponse;
import com.library.enums.BookAvailability;
import com.library.enums.BookStatusFilter;
import com.library.enums.ImageFolder;
import com.library.exception.BusinessException;
import com.library.exception.ErrorCode;
import com.library.service.book.BookActivityService;
import com.library.service.book.BookService;
import com.library.service.common.ImageStorage;
import com.library.util.Csv;
import jakarta.validation.Valid;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

// ADMIN only (SecurityConfig /api/admin/**); sees hidden books too
@RestController
@RequestMapping("/api/admin/books")
public class AdminBookController {

	private final BookService bookService;
	private final BookActivityService activityService;
	private final ImageStorage images;

	public AdminBookController(BookService bookService, BookActivityService activityService, ImageStorage images) {
		this.bookService = bookService;
		this.activityService = activityService;
		this.images = images;
	}

	// same filters as the public catalog, plus status; list params repeat (?genreId=3&genreId=7)
	@GetMapping
	ApiResponse<PageResponse<AdminBookRow>> search(@RequestParam(required = false) String q, @RequestParam(required = false) List<Long> genreId,
			@RequestParam(required = false) BookAvailability availability,
			@RequestParam(defaultValue = "ALL") BookStatusFilter status, @PageableDefault(sort = "title") Pageable pageable) {
		return ApiResponse.ok(bookService.adminSearch(q, genreId, availability, status, pageable));
	}

	// the rows the list would show, in one CSV file (UTF-8 with a BOM so Excel reads Vietnamese correctly)
	@GetMapping(value = "/export.csv", produces = "text/csv")
	ResponseEntity<byte[]> export(@RequestParam(required = false) String q, @RequestParam(required = false) List<Long> genreId,
			@RequestParam(required = false) BookAvailability availability,
			@RequestParam(defaultValue = "ALL") BookStatusFilter status, @PageableDefault(sort = "title") Pageable pageable) {
		return Csv.download("sach.csv", bookService.adminExportCsv(q, genreId, availability, status, pageable.getSort()));
	}

	@GetMapping("/{id}")
	ApiResponse<BookResponse> get(@PathVariable Long id) {
		return ApiResponse.ok(bookService.get(id, true));
	}

	// the drawer: inventory history, current borrowers, reservation queue
	@GetMapping("/{id}/activity")
	ApiResponse<BookActivity> activity(@PathVariable Long id) {
		return ApiResponse.ok(activityService.activity(id));
	}

	// shortcut: a replaced or abandoned cover file stays on disk; add a cleanup job if uploads pile up
	@PostMapping(path = "/cover", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	ApiResponse<Map<String, String>> uploadCover(@RequestParam("file") MultipartFile file) {
		try {
			return ApiResponse.ok(Map.of("url", "/api/covers/" + images.save(ImageFolder.COVERS, file.getBytes())));
		}
		catch (IOException ex) {
			throw new BusinessException(ErrorCode.IMAGE_INVALID);
		}
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	ApiResponse<BookResponse> create(@AuthenticationPrincipal Long adminId, @Valid @RequestBody BookRequest request) {
		return ApiResponse.ok(bookService.create(request, adminId));
	}

	@PutMapping("/{id}")
	ApiResponse<BookResponse> update(@PathVariable Long id, @Valid @RequestBody BookRequest request) {
		return ApiResponse.ok(bookService.update(id, request));
	}

	@PatchMapping("/{id}/inventory")
	ApiResponse<BookResponse> changeInventory(@AuthenticationPrincipal Long adminId, @PathVariable Long id, @Valid @RequestBody InventoryRequest request) {
		return ApiResponse.ok(bookService.changeTotalCopies(id, request.getTotalCopies(), adminId));
	}

	// soft delete: hidden from the catalog, history kept
	@DeleteMapping("/{id}")
	ApiResponse<Void> deactivate(@PathVariable Long id) {
		bookService.deactivate(id);
		return ApiResponse.ok();
	}

	@PostMapping("/{id}/restore")
	ApiResponse<BookResponse> restore(@PathVariable Long id) {
		return ApiResponse.ok(bookService.activate(id));
	}

}
