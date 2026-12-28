package com.splitexpenses.backend.group;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

import org.springframework.data.annotation.Id;
import org.springframework.data.relational.core.mapping.Table;

/** The {@code id} is internal; only {@code publicId} leaves the backend (ADR-0006). */
@Table("groups")
public record Group(@Id Long id, String publicId, String name, Instant createdAt) {

	static Group create(String publicId, String name) {
		// timestamptz keeps microseconds: truncate so the create response equals later reads.
		return new Group(null, publicId, name, Instant.now().truncatedTo(ChronoUnit.MICROS));
	}

}
