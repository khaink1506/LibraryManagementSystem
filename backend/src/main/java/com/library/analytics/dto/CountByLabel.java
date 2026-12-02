package com.library.analytics.dto;

/** A ranked row: a book or genre (id + label) and how many loans it had. */
public record CountByLabel(Long id, String label, long count) {
}
