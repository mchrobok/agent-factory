package com.splitexpenses.backend.person;

import java.time.Instant;

public record PersonResponse(Long id, String name, Instant createdAt) {

	public static PersonResponse from(Person person) {
		return new PersonResponse(person.id(), person.name(), person.createdAt());
	}

}
