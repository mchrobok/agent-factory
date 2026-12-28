package com.splitexpenses.backend.web;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

/** Body carrying a group or person name. The name is stripped before it is validated. */
public record NameRequest(@NotBlank @Size(max = 100) String name) {

	public NameRequest {
		name = name == null ? null : name.strip();
	}

}
