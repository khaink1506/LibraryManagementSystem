package com.library.enums;

/** Where a kind of picture lives; the enum (not a string from the request) picks the directory. */
public enum ImageFolder {
	AVATARS("avatars"), COVERS("covers");

	private final String dirName;

	ImageFolder(String dirName) {
		this.dirName = dirName;
	}

	public String dirName() {
		return dirName;
	}
}
