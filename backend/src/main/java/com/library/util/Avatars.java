package com.library.util;

public final class Avatars {

	private Avatars() {
	}

	/** Public URL of a stored avatar file (users.avatar_file), null when the user has none. */
	public static String url(String avatarFile) {
		return avatarFile == null ? null : "/api/avatars/" + avatarFile;
	}

}
