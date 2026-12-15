package com.library.controller.common;

import java.nio.file.Path;
import java.time.Duration;

import com.library.enums.ImageFolder;
import com.library.service.common.ImageStorage;
import org.springframework.core.io.FileSystemResource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.MediaTypeFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;

// public (SecurityConfig): <img> tags send no Bearer token; file names are random 128-bit values
@RestController
public class ImageController {

	private final ImageStorage images;

	public ImageController(ImageStorage images) {
		this.images = images;
	}

	@GetMapping("/api/avatars/{name}")
	ResponseEntity<FileSystemResource> avatar(@PathVariable String name) {
		return serve(ImageFolder.AVATARS, name);
	}

	@GetMapping("/api/covers/{name}")
	ResponseEntity<FileSystemResource> cover(@PathVariable String name) {
		return serve(ImageFolder.COVERS, name);
	}

	// a new picture gets a new name, so a file never changes: cache it for long
	private ResponseEntity<FileSystemResource> serve(ImageFolder folder, String name) {
		return images.find(folder, name)
			.map(Path::toFile)
			.map(FileSystemResource::new)
			.map(resource -> ResponseEntity.ok()
				.contentType(MediaTypeFactory.getMediaType(resource).orElse(MediaType.APPLICATION_OCTET_STREAM))
				.cacheControl(CacheControl.maxAge(Duration.ofDays(365)).cachePublic().immutable())
				.header("X-Content-Type-Options", "nosniff")
				.body(resource))
			.orElse(ResponseEntity.notFound().build());
	}

}
