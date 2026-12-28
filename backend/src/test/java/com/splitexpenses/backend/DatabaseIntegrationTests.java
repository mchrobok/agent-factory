package com.splitexpenses.backend;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.Map;

import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.env.Environment;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;

class DatabaseIntegrationTests extends AbstractIntegrationTest {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private JdbcTemplate jdbcTemplate;

	@Autowired
	private Flyway flyway;

	@Autowired
	private Environment environment;

	@Test
	void baselineMigrationIsApplied() {
		List<Map<String, Object>> rows = jdbcTemplate.queryForList(
				"select description, type, success from flyway_schema_history where version = '1'");

		assertThat(rows).singleElement().satisfies(row -> assertThat(row)
				.containsEntry("description", "baseline")
				.containsEntry("type", "SQL")
				.containsEntry("success", true));
	}

	@Test
	void noMigrationIsPending() {
		assertThat(flyway.info().pending()).isEmpty();
		assertThat(flyway.info().current()).isNotNull();
	}

	@Test
	void noMigrationHasFailed() {
		Integer failed = jdbcTemplate.queryForObject(
				"select count(*) from flyway_schema_history where success = false", Integer.class);

		assertThat(failed).isZero();
	}

	@Test
	void healthReportsDatabaseUpWithoutDetails() throws Exception {
		mockMvc.perform(get("/actuator/health"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.status").value("UP"))
				.andExpect(jsonPath("$.components.db.status").value("UP"))
				.andExpect(jsonPath("$.components.db.details").doesNotExist());
	}

	// The service connection bypasses these properties, so no other test would catch a wrong default.
	@Test
	void datasourceDefaultsMatchDockerCompose() {
		assertThat(environment.getProperty("spring.datasource.url"))
				.isEqualTo("jdbc:postgresql://localhost:5432/splitexpenses");
		assertThat(environment.getProperty("spring.datasource.username")).isEqualTo("splitexpenses");
		assertThat(environment.getProperty("spring.datasource.password")).isEqualTo("splitexpenses");
	}

}
