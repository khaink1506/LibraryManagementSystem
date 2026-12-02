package com.library.analytics.dto;

// most borrowed books, with what the dashboard card shows
public record TopBook(Long id, String title, String author, String coverUrl, long count) {
}
