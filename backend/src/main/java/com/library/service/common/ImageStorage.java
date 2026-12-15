package com.library.service.common;

import java.nio.file.Path;
import java.util.Optional;

import com.library.enums.ImageFolder;

/** Stores uploaded pictures (avatars, covers) on disk under random names. */
public interface ImageStorage {

	String save(ImageFolder folder, byte[] bytes);

	Optional<Path> find(ImageFolder folder, String name);

	void delete(ImageFolder folder, String name);

}
