package com.library.db;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Set;
import java.util.TreeSet;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.Stream;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.Test;

/** Every sample book must have its cover shipped with the frontend. No database needed. */
class SeedCoverFilesTest {

	private static final Path SEED = Path.of("src/main/resources/db/seed/R__seed_dev_books.sql");
	private static final Path COVERS = Path.of("../frontend/public/seed-covers");

	@Test
	void everySampleBookHasExactlyOneReadableCover() throws IOException {
		Set<String> expected = Pattern.compile("\\('(\\d{13})',")
				.matcher(Files.readString(SEED, StandardCharsets.UTF_8))
				.results().map(m -> m.group(1) + ".jpg").collect(Collectors.toCollection(TreeSet::new));
		assertEquals(50, expected.size());

		try (Stream<Path> files = Files.list(COVERS)) {
			assertEquals(expected, files.map(f -> f.getFileName().toString())
					.collect(Collectors.toCollection(TreeSet::new)));
		}
		for (String name : expected) {
			byte[] bytes = Files.readAllBytes(COVERS.resolve(name));
			// JPEG start and end markers: catches HTML error pages and truncated downloads
			assertTrue(bytes.length > 1000 && (bytes[0] & 0xff) == 0xff && (bytes[1] & 0xff) == 0xd8
					&& (bytes[bytes.length - 2] & 0xff) == 0xff && (bytes[bytes.length - 1] & 0xff) == 0xd9, name);
			var image = ImageIO.read(COVERS.resolve(name).toFile());
			assertTrue(image != null && image.getWidth() >= 100 && image.getHeight() >= 150, name);
		}
	}
}
