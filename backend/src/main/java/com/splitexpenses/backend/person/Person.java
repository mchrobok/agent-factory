package com.splitexpenses.backend.person;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Table;

/** Own aggregate root; references its group by id (ADR-0005). */
@Table("people")
public record Person(@Id Long id, Long groupId, String name, Instant createdAt) {

	static Person create(Long groupId, String name) {
		// timestamptz keeps microseconds: truncate so the create response equals later reads.
		return new Person(null, groupId, name, Instant.now().truncatedTo(ChronoUnit.MICROS));
	}

	Person renamed(String newName) {
		return new Person(id, groupId, newName, createdAt);
	}

}
