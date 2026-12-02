package com.library.book;

import java.io.IOException;
import java.time.ZoneId;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

import com.library.book.dto.AdminBookRow;
import com.library.book.dto.BookRequest;
import com.library.book.dto.BookResponse;
import com.library.book.dto.InventoryRequest;
import com.library.common.Csv;
import com.library.common.ImageStorage;
import com.library.common.PageResponse;
import com.library.common.error.BusinessException;
import com.library.common.error.ErrorCode;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.oauth2.jwt.Jwt;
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

	/** Shown / hidden / both, for the admin list and the export. */
	public enum Status {
		ACTIVE, HIDDEN, ALL
	}

	private final BookService bookService;
	private final BookActivityService activityService;
	private final ImageStorage images;
	private final ZoneId zone;

	public AdminBookController(BookService bookService, BookActivityService activityService, ImageStorage images,
			@Value("${app.zone:Asia/Ho_Chi_Minh}") ZoneId zone) {
		this.bookService = bookService;
		this.activityService = activityService;
		this.images = images;
		this.zone = zone;
	}

	// same filters as the public catalog, plus status; list params repeat (?genreId=3&genreId=7)
	@GetMapping
	PageResponse<AdminBookRow> search(@RequestParam(required = false) String q, @RequestParam(required = false) List<Long> genreId,
			@RequestParam(required = false) BookFilter.Availability availability,
			@RequestParam(defaultValue = "ALL") Status status, @PageableDefault(sort = "title") Pageable pageable) {
		return bookService.adminSearch(filter(q, genreId, availability, status), pageable);
	}

	// the rows the list would show, in one CSV file (UTF-8 with a BOM so Excel reads Vietnamese correctly)
	@GetMapping(value = "/export.csv", produces = "text/csv")
	ResponseEntity<byte[]> export(@RequestParam(required = false) String q, @RequestParam(required = false) List<Long> genreId,
			@RequestParam(required = false) BookFilter.Availability availability,
			@RequestParam(defaultValue = "ALL") Status status, @PageableDefault(sort = "title") Pageable pageable) {
		List<AdminBookRow> rows = bookService.adminExport(filter(q, genreId, availability, status), pageable.getSort());
		DateTimeFormatter day = DateTimeFormatter.ofPattern("dd/MM/yyyy").withZone(zone);
		return Csv.download("sach.csv", List.of("ID", "ISBN", "Tên sách", "Tác giả", "Thể loại", "Tổng số bản", "Còn trên kệ",
				"Đang giữ", "Đang cho mượn", "Trạng thái", "Ngày tạo"),
				rows.stream().map(r -> List.of(String.valueOf(r.id()), nullToEmpty(r.isbn()), r.title(), r.author(),
						String.join(", ", r.genres()), String.valueOf(r.totalCopies()), String.valueOf(r.availableCopies()),
						String.valueOf(r.onHoldCopies()), String.valueOf(r.borrowedCopies()), r.active() ? "Đang hiện" : "Đã ẩn",
						day.format(r.createdAt()))));
	}

	@GetMapping("/{id}")
	BookResponse get(@PathVariable Long id) {
		return bookService.get(id, true);
	}

	// the drawer: inventory history, current borrowers, reservation queue
	@GetMapping("/{id}/activity")
	BookActivityService.BookActivity activity(@PathVariable Long id) {
		return activityService.activity(id);
	}

	// shortcut: a replaced or abandoned cover file stays on disk; add a cleanup job if uploads pile up
	@PostMapping(path = "/cover", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
	Map<String, String> uploadCover(@RequestParam("file") MultipartFile file) {
		try {
			return Map.of("url", "/api/covers/" + images.save(ImageStorage.Folder.COVERS, file.getBytes()));
		}
		catch (IOException ex) {
			throw new BusinessException(ErrorCode.IMAGE_INVALID);
		}
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	BookResponse create(@AuthenticationPrincipal Jwt jwt, @Valid @RequestBody BookRequest request) {
		return bookService.create(request, Long.valueOf(jwt.getSubject()));
	}

	@PutMapping("/{id}")
	BookResponse update(@PathVariable Long id, @Valid @RequestBody BookRequest request) {
		return bookService.update(id, request);
	}

	@PatchMapping("/{id}/inventory")
	BookResponse changeInventory(@AuthenticationPrincipal Jwt jwt, @PathVariable Long id, @Valid @RequestBody InventoryRequest request) {
		return bookService.changeTotalCopies(id, request.totalCopies(), Long.valueOf(jwt.getSubject()));
	}

	// soft delete: hidden from the catalog, history kept
	@DeleteMapping("/{id}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	void deactivate(@PathVariable Long id) {
		bookService.deactivate(id);
	}

	@PostMapping("/{id}/restore")
	BookResponse restore(@PathVariable Long id) {
		return bookService.activate(id);
	}

	private static BookFilter filter(String q, List<Long> genreId, BookFilter.Availability availability, Status status) {
		Boolean active = switch (status) {
			case ACTIVE -> true;
			case HIDDEN -> false;
			case ALL -> null;
		};
		return new BookFilter(q, genreId, null, availability, null, null, null, active);
	}

	private static String nullToEmpty(String value) {
		return value == null ? "" : value;
	}

}
