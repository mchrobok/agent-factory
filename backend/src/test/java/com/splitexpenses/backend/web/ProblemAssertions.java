package com.splitexpenses.backend.web;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.ResultMatcher;

public final class ProblemAssertions {

	private ProblemAssertions() {
	}

	/** The shape every error shares; also guards against leaked internals. */
	public static ResultMatcher problem(int expected) {
		return result -> {
			status().is(expected).match(result);
			content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON).match(result);
			jsonPath("$.status").value(expected).match(result);
			jsonPath("$.title").isNotEmpty().match(result);
			jsonPath("$.trace").doesNotExist().match(result);
			jsonPath("$.code").doesNotExist().match(result);
			assertThat(result.getResponse().getContentAsString())
					.doesNotContain("Exception", "insert into", "SELECT", "groupId");
		};
	}

}
