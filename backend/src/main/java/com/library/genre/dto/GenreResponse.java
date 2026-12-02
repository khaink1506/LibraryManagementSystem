package com.library.genre.dto;

public record GenreResponse(Long id, String name, Long parentId, String description, String icon, String color, boolean active) {
}
