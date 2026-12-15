package com.library.service.review;

import com.library.dto.response.review.AdminReviewDetail;
import com.library.dto.response.review.AdminReviewRow;
import com.library.dto.response.common.PageResponse;
import com.library.enums.ReviewStatus;
import org.springframework.data.domain.Pageable;

public interface AdminReviewService {

	PageResponse<AdminReviewRow> list(ReviewStatus status, Integer rating, String q, Pageable pageable);

	AdminReviewDetail detail(Long id);

	AdminReviewDetail hide(Long id, Long adminId, String reason);

	AdminReviewDetail unhide(Long id);

	AdminReviewDetail dismissReports(Long id);

	void delete(Long id);

}
