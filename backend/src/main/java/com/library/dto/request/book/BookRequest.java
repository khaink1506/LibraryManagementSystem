package com.library.dto.request.book;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.util.Set;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

/**
 * Book details. {@code totalCopies} is only read on create; later stock changes go through PATCH .../inventory.
 */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class BookRequest {

	@Size(max = 20, message = "ISBN tối đa 20 ký tự")
	private String isbn;

	@NotBlank(message = "Tên sách không được để trống")
	@Size(max = 255, message = "Tên sách tối đa 255 ký tự")
	private String title;

	@NotBlank(message = "Tác giả không được để trống")
	@Size(max = 255, message = "Tác giả tối đa 255 ký tự")
	private String author;

	@Size(max = 255, message = "Nhà xuất bản tối đa 255 ký tự")
	private String publisher;

	@Min(value = 1000, message = "Năm xuất bản không hợp lệ")
	@Max(value = 2100, message = "Năm xuất bản không hợp lệ")
	private Integer publishedYear;

	@Size(max = 50, message = "Ngôn ngữ tối đa 50 ký tự")
	private String language;

	@Size(max = 4000, message = "Mô tả tối đa 4000 ký tự")
	private String description;

	// only http(s) or a cover uploaded here (POST /api/admin/books/cover): a "javascript:" URL would be dangerous
	// if ever rendered as a link
	@Size(max = 500, message = "Đường dẫn ảnh bìa tối đa 500 ký tự")
	@Pattern(regexp = "https?://\\S+|/api/covers/[0-9a-f]{32}\\.(jpg|png|webp)", message = "Ảnh bìa phải là đường dẫn http(s) hoặc ảnh đã tải lên")
	private String coverUrl;

	private Set<Long> genreIds;

	@Min(value = 0, message = "Số bản không được âm")
	@Max(value = 10000, message = "Số bản tối đa 10000")
	private Integer totalCopies;

	public void setIsbn(String isbn) {
		isbn = blankToNull(isbn);
		this.isbn = isbn;
	}

	public void setTitle(String title) {
		title = title == null ? null : title.strip();
		this.title = title;
	}

	public void setAuthor(String author) {
		author = author == null ? null : author.strip();
		this.author = author;
	}

	public void setPublisher(String publisher) {
		publisher = blankToNull(publisher);
		this.publisher = publisher;
	}

	public void setLanguage(String language) {
		language = blankToNull(language);
		this.language = language;
	}

	public void setDescription(String description) {
		description = blankToNull(description);
		this.description = description;
	}

	public void setCoverUrl(String coverUrl) {
		coverUrl = blankToNull(coverUrl);
		this.coverUrl = coverUrl;
	}

	public void setGenreIds(Set<Long> genreIds) {
		genreIds = genreIds == null ? Set.of() : genreIds;
		this.genreIds = genreIds;
	}

	private static String blankToNull(String value) {
		return value == null || value.isBlank() ? null : value.strip();
	}

}
