package com.library.repository.book;

import com.library.entity.BookInventoryEvent;
import org.springframework.data.jpa.repository.JpaRepository;

public interface BookInventoryEventRepository extends JpaRepository<BookInventoryEvent, Long> {
}
