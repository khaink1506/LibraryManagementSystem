package com.library.repository.policy;

import com.library.entity.LibraryPolicy;
import org.springframework.data.jpa.repository.JpaRepository;

public interface LibraryPolicyRepository extends JpaRepository<LibraryPolicy, Byte> {
}
