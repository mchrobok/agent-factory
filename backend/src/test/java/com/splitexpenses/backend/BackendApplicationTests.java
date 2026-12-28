package com.splitexpenses.backend;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;

import com.jayway.jsonpath.JsonPath;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest
@AutoConfigureMockMvc
class BackendApplicationTests {

	@Autowired
	private MockMvc mockMvc;

	@Test
	void contextLoads() {
	}

	@Test
	void pingReturnsContract() throws Exception {
		mockMvc.perform(get("/api/ping"))
				.andExpect(status().isOk())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_JSON))
				.andExpect(jsonPath("$.length()").value(3))
				.andExpect(jsonPath("$.status").value("ok"))
				.andExpect(jsonPath("$.service").value("split-expenses-backend"))
				.andExpect(jsonPath("$.time").isString());
	}

	@Test
	void pingReturnsCurrentTime() throws Exception {
		Instant before = Instant.now();
		String body = mockMvc.perform(get("/api/ping"))
				.andReturn().getResponse().getContentAsString();
		Instant after = Instant.now();

		Instant time = Instant.parse(JsonPath.read(body, "$.time"));

		assertThat(time).isBetween(before, after);
	}

	@Test
	void healthIsUp() throws Exception {
		// T1 has no datasource; Actuator hides components by default, so only top-level
		// status is asserted here. A `db: UP` component check belongs to T2 (see ADR-0001).
		mockMvc.perform(get("/actuator/health"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("UP"));
	}

	@Test
	void unknownPathIsNotFound() throws Exception {
		mockMvc.perform(get("/api/does-not-exist"))
				.andExpect(status().isNotFound());
	}

	@Test
	void postPingIsNotAllowed() throws Exception {
		mockMvc.perform(post("/api/ping"))
				.andExpect(status().isMethodNotAllowed());
	}

	@Test
	void onlyHealthActuatorEndpointIsExposed() throws Exception {
		mockMvc.perform(get("/actuator/env"))
				.andExpect(status().isNotFound());
	}

}
