package com.library.common;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Arrays;
import java.util.Optional;
import java.util.UUID;
import java.util.regex.Pattern;

import com.library.common.error.BusinessException;
import com.library.common.error.ErrorCode;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

/**
 * Uploaded pictures (avatars, book covers) on the local disk, one sub-folder of {@code app.uploads.dir} each. The type is
 * decided from the file's first bytes, never from its name or the browser's Content-Type, and files get random names,
 * so an upload cannot pick its own path.
 */
@Component
public class ImageStorage {

	/** Where a kind of picture lives; the enum (not a string from the request) picks the directory. */
	public enum Folder {
		AVATARS("avatars"), COVERS("covers");

		private final String dirName;

		Folder(String dirName) {
			this.dirName = dirName;
		}
	}

	static final long MAX_BYTES = 2 * 1024 * 1024;

	// what newFileName produces: the only names read() accepts (no "../", no other directory)
	private static final Pattern FILE_NAME = Pattern.compile("[0-9a-f]{32}\\.(jpg|png|webp)");

	private final Path root;

	public ImageStorage(@Value("${app.uploads.dir:uploads}") String uploadsDir) {
		this.root = Path.of(uploadsDir).toAbsolutePath().normalize();
	}

	private Path dir(Folder folder) {
		return root.resolve(folder.dirName);
	}

	/** Validates and writes the picture; returns its new file name. */
	public String save(Folder folder, byte[] bytes) {
		if (bytes.length == 0 || bytes.length > MAX_BYTES) {
			throw new BusinessException(ErrorCode.IMAGE_INVALID);
		}
		String extension = extensionOf(bytes).orElseThrow(() -> new BusinessException(ErrorCode.IMAGE_INVALID));
		String name = UUID.randomUUID().toString().replace("-", "") + "." + extension;
		try {
			Files.createDirectories(dir(folder));
			Files.write(dir(folder).resolve(name), bytes);
		}
		catch (IOException ex) {
			throw new UncheckedIOException("Cannot store image", ex);
		}
		return name;
	}

	/** The file for a name produced by {@link #save}; empty for any other name or a missing file. */
	public Optional<Path> find(Folder folder, String name) {
		if (name == null || !FILE_NAME.matcher(name).matches()) {
			return Optional.empty();
		}
		Path file = dir(folder).resolve(name);
		return Files.isRegularFile(file) ? Optional.of(file) : Optional.empty();
	}

	public void delete(Folder folder, String name) {
		find(folder, name).ifPresent(file -> {
			try {
				Files.deleteIfExists(file);
			}
			catch (IOException ex) {
				// an orphan file is harmless; the record already points at the new picture
			}
		});
	}

	// magic numbers: JPEG FF D8 FF, PNG 89 'PNG' 0D 0A 1A 0A, WebP 'RIFF' ???? 'WEBP'
	static Optional<String> extensionOf(byte[] b) {
		if (b.length >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) {
			return Optional.of("jpg");
		}
		byte[] png = { (byte) 0x89, 'P', 'N', 'G', 0x0D, 0x0A, 0x1A, 0x0A };
		if (b.length >= 8 && Arrays.equals(Arrays.copyOf(b, 8), png)) {
			return Optional.of("png");
		}
		if (b.length >= 12 && new String(b, 0, 4, StandardCharsets.US_ASCII).equals("RIFF")
				&& new String(b, 8, 4, StandardCharsets.US_ASCII).equals("WEBP")) {
			return Optional.of("webp");
		}
		return Optional.empty();
	}

}
