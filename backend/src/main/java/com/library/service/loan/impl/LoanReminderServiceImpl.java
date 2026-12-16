package com.library.service.loan.impl;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.temporal.ChronoUnit;
import java.util.List;

import com.library.dto.event.EmailMessage;
import com.library.entity.Book;
import com.library.entity.Loan;
import com.library.entity.User;
import com.library.enums.LoanStatus;
import com.library.enums.ReminderKind;
import com.library.repository.book.BookRepository;
import com.library.repository.loan.LoanRepository;
import com.library.repository.user.UserRepository;
import com.library.service.email.EmailService;
import com.library.service.loan.LoanReminderService;
import com.library.util.LibraryTime;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class LoanReminderServiceImpl implements LoanReminderService {

	private static final DateTimeFormatter DAY = DateTimeFormatter.ofPattern("dd/MM/yyyy");

	private final LoanRepository loans;
	private final UserRepository users;
	private final BookRepository books;
	private final EmailService emailService;
	private final LibraryTime time;
	private final int daysBefore;

	public LoanReminderServiceImpl(LoanRepository loans, UserRepository users, BookRepository books,
			EmailService emailService, LibraryTime time, @Value("${app.reminders.days-before}") int daysBefore) {
		this.loans = loans;
		this.users = users;
		this.books = books;
		this.emailService = emailService;
		this.time = time;
		this.daysBefore = daysBefore;
	}

	@Transactional(readOnly = true)
	@Override
	public List<Long> dueSoonLoanIds() {
		LocalDate today = time.today();
		return loans.findActiveIdsDueBetween(today, today.plusDays(daysBefore));
	}

	@Transactional(readOnly = true)
	@Override
	public List<Long> overdueLoanIds() {
		return loans.findOverdueIds(time.today());
	}

	@Transactional
	@Override
	public void remind(Long loanId, ReminderKind kind) {
		LocalDate today = time.today();
		Loan loan = loans.findById(loanId).orElseThrow();
		boolean applies = kind == ReminderKind.OVERDUE ? loan.isOverdueOn(today)
				: loan.getStatus() == LoanStatus.ACTIVE && !loan.getDueDate().isBefore(today);
		User user = users.findById(loan.getUserId()).orElseThrow();
		// the reader's "due reminders" setting covers these emails too
		if (!applies || !user.isEnabled() || !user.isNotifyDueReminders()) {
			return;
		}
		LocalDate key = kind == ReminderKind.DUE_SOON ? loan.getDueDate() : today;
		if (loans.markReminded(loanId, kind.name(), key, time.now()) == 0) {
			return; // already sent
		}
		String title = books.findById(loan.getBookId()).map(Book::getTitle).orElse("");
		emailService.send(kind == ReminderKind.DUE_SOON ? dueSoon(user, title, loan.getDueDate())
				: overdue(user, title, loan.getDueDate(), ChronoUnit.DAYS.between(loan.getDueDate(), today)));
	}

	private static EmailMessage dueSoon(User user, String title, LocalDate dueDate) {
		return new EmailMessage(user.getEmail(), "Sắp đến hạn trả sách: " + title, """
				Chào %s,

				Sách "%s" bạn đang mượn đến hạn trả vào ngày %s.
				Vui lòng trả sách đúng hạn hoặc gia hạn trên trang "Sách đang mượn" để tránh bị phạt.

				Thư viện""".formatted(user.getFullName(), title, DAY.format(dueDate)));
	}

	private static EmailMessage overdue(User user, String title, LocalDate dueDate, long daysLate) {
		return new EmailMessage(user.getEmail(), "Sách quá hạn trả: " + title, """
				Chào %s,

				Sách "%s" đã quá hạn trả %d ngày (hạn ngày %s). Tiền phạt tăng thêm mỗi ngày cho đến khi bạn trả sách.
				Vui lòng mang sách đến quầy thủ thư sớm nhất có thể.

				Thư viện""".formatted(user.getFullName(), title, daysLate, DAY.format(dueDate)));
	}

}
