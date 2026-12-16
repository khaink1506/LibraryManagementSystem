package com.library.dto.response.book;

import lombok.AllArgsConstructor;
import lombok.Getter;
import lombok.Setter;
import lombok.NoArgsConstructor;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

/** The admin book drawer: inventory history and current borrowers. */
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
public class BookActivity {

	private List<InventoryEntry> inventory;
	private List<Borrower> borrowers;

	@Getter
	@Setter
	@NoArgsConstructor
	@AllArgsConstructor
	public static class InventoryEntry {

		private int fromTotal;
		private int toTotal;
		private String reason;
		private String changedBy;
		private Instant at;
	}

	@Getter
	@Setter
	@NoArgsConstructor
	@AllArgsConstructor
	public static class Borrower {

		private Long loanId;
		private String userName;
		private String userEmail;
		private Instant borrowedAt;
		private LocalDate dueDate;
		private boolean overdue;
	}

}
