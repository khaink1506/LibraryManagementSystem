package com.library.util;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;

/** CSV downloads for admin pages (books, payments). */
public final class Csv {

	private Csv() {
	}

	// RFC 4180: quote every field, double the quotes inside. A leading = + - @ is prefixed with ' so Excel never runs
	// it as a formula (CSV injection).
	public static String line(List<String> fields) {
		return fields.stream().map(field -> {
			String safe = !field.isEmpty() && "=+-@\t\r".indexOf(field.charAt(0)) >= 0 ? "'" + field : field;
			return "\"" + safe.replace("\"", "\"\"") + "\"";
		}).collect(Collectors.joining(","));
	}

	/** The header and rows as file content, UTF-8 with a BOM so Excel reads Vietnamese correctly. */
	public static byte[] toBytes(List<String> header, Stream<List<String>> rows) {
		String csv = "﻿" +Stream.concat(Stream.of(line(header)), rows.map(Csv::line)).collect(Collectors.joining("\r\n")) + "\r\n";
		return csv.getBytes(StandardCharsets.UTF_8);
	}

	/** Wraps CSV content (from {@link #toBytes}) as a file download. */
	public static ResponseEntity<byte[]> download(String filename, byte[] csv) {
		return ResponseEntity.ok()
			.contentType(new MediaType("text", "csv", StandardCharsets.UTF_8))
			.header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment().filename(filename).build().toString())
			.body(csv);
	}

}
