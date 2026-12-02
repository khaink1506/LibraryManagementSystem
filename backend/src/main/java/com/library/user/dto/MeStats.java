package com.library.user.dto;

// booksRead: loans returned; reviewsWritten: reviews of the reader
public record MeStats(long booksRead, long reviewsWritten) {
}
