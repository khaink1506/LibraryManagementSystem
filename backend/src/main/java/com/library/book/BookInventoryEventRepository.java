package com.library.book;

import org.springframework.data.jpa.repository.JpaRepository;

public interface BookInventoryEventRepository extends JpaRepository<BookInventoryEvent, Long> {
}
