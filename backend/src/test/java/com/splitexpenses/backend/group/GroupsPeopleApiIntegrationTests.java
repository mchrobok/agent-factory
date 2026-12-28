package com.splitexpenses.backend.group;

import static com.splitexpenses.backend.web.ProblemAssertions.problem;
import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Map;
import java.util.stream.Stream;

import com.jayway.jsonpath.JsonPath;
import com.splitexpenses.backend.AbstractIntegrationTest;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

class GroupsPeopleApiIntegrationTests extends AbstractIntegrationTest {

	@Autowired
	private MockMvc mockMvc;

	@Autowired
	private JdbcTemplate jdbc;

	@Test
	void fullFlowPersists() throws Exception {
		String group = createGroup("Spain trip");
		assertThat(this.<List<Object>>read(fetch("/api/groups/" + group), "$.people")).isEmpty();

		long anna = addPerson(group, "Anna");
		long ben = addPerson(group, "Ben");
		long cara = addPerson(group, "Cara");
		call(body(patch(person(group, anna)), "Zoe"), 200);
		call(delete(person(group, ben)), 204);

		String list = fetch("/api/groups/" + group + "/people");
		String details = fetch("/api/groups/" + group);
		assertThat(this.<List<String>>read(list, "$[*].name")).containsExactly("Zoe", "Cara");
		assertThat(this.<List<String>>read(details, "$.people[*].name")).containsExactly("Zoe", "Cara");
		assertThat(this.<List<Number>>read(list, "$[*].id")).extracting(Number::longValue).containsExactly(anna, cara);
		assertThat(namesInDatabase(group)).containsExactly("Zoe", "Cara");
	}

	@Test
	void personCannotBeChangedThroughAnotherGroup() throws Exception {
		String own = createGroup("A");
		String other = createGroup("B");
		long anna = addPerson(own, "Anna");

		mockMvc.perform(body(patch(person(other, anna)), "Eve")).andExpect(problem(404));
		mockMvc.perform(delete(person(other, anna))).andExpect(problem(404));

		assertThat(namesInDatabase(own)).containsExactly("Anna");
		assertThat(namesInDatabase(other)).isEmpty();
	}

	@Test
	void duplicateNamesAreAllowed() throws Exception {
		String group = createGroup("Trip");

		long first = addPerson(group, "Anna");
		long second = addPerson(group, "Anna");
		long third = addPerson(group, "anna");
		long ben = addPerson(group, "Ben");
		call(body(patch(person(group, ben)), "Anna"), 200);
		call(body(patch(person(group, ben)), "Anna"), 200);

		assertThat(List.of(first, second, third, ben)).doesNotHaveDuplicates();
		assertThat(namesInDatabase(group)).containsExactly("Anna", "Anna", "anna", "Anna");
	}

	@Test
	void createdAtIsStableAcrossReadsAndRename() throws Exception {
		String created = call(body(post("/api/groups"), "Trip"), 201);
		String group = read(created, "$.id");
		String added = call(body(post("/api/groups/" + group + "/people"), "Anna"), 201);
		long anna = this.<Number>read(added, "$.id").longValue();
		String renamed = call(body(patch(person(group, anna)), "Ania"), 200);

		String details = fetch("/api/groups/" + group);

		String groupCreatedAt = read(created, "$.createdAt");
		String personCreatedAt = read(added, "$.createdAt");
		assertThat(this.<String>read(details, "$.createdAt")).isNotNull().isEqualTo(groupCreatedAt);
		assertThat(this.<String>read(renamed, "$.createdAt")).isNotNull().isEqualTo(personCreatedAt);
		assertThat(this.<String>read(details, "$.people[0].createdAt")).isEqualTo(personCreatedAt);
	}

	@Test
	void removedPersonIsGone() throws Exception {
		String group = createGroup("Trip");
		long anna = addPerson(group, "Anna");

		call(delete(person(group, anna)), 204);

		mockMvc.perform(delete(person(group, anna))).andExpect(problem(404));
		mockMvc.perform(body(patch(person(group, anna)), "Ania")).andExpect(problem(404));
	}

	@Test
	void namesAreStoredVerbatim() throws Exception {
		String group = createGroup("Trip");
		String unicode = "Zażółć gęślą \uD83C\uDF89";
		String sql = "'; DROP TABLE people;--";

		addPerson(group, unicode);
		addPerson(group, sql);

		assertThat(this.<List<String>>read(fetch("/api/groups/" + group + "/people"), "$[*].name"))
				.containsExactly(unicode, sql);
		assertThat(namesInDatabase(group)).containsExactly(unicode, sql);
	}

	@Test
	void onlyPublicIdAddressesGroups() throws Exception {
		var response = mockMvc.perform(body(post("/api/groups"), "Trip")).andExpect(status().isCreated())
				.andReturn().getResponse();
		String created = response.getContentAsString(StandardCharsets.UTF_8);
		String group = read(created, "$.id");
		Long internalId = jdbc.queryForObject("select id from groups where public_id = ?", Long.class, group);

		assertThat(group).matches("^[A-Za-z0-9_-]{22,}$");
		assertThat(response.getHeader("Location")).isEqualTo("/api/groups/" + group);
		assertThat(this.<String>read(created, "$.shareUrl")).isEqualTo("/g/" + group);
		assertThat(this.<Map<String, Object>>read(created, "$")).containsOnlyKeys("id", "name", "shareUrl",
				"createdAt");

		addPerson(group, "Anna");
		String details = fetch("/api/groups/" + group);
		assertThat(this.<Map<String, Object>>read(details, "$")).containsOnlyKeys("id", "name", "createdAt", "people");
		assertThat(this.<Map<String, Object>>read(details, "$.people[0]")).containsOnlyKeys("id", "name", "createdAt");

		mockMvc.perform(get("/api/groups/" + internalId)).andExpect(problem(404));
		mockMvc.perform(get("/api/groups/" + internalId + "/people")).andExpect(problem(404));
		mockMvc.perform(body(post("/api/groups/" + internalId + "/people"), "Eve")).andExpect(problem(404));
		mockMvc.perform(get("/api/groups")).andExpect(problem(405));
	}

	@Test
	void sameGroupNameGivesDifferentIds() throws Exception {
		assertThat(Stream.of(createGroup("Trip"), createGroup("Trip"), createGroup("Trip"))).doesNotHaveDuplicates();
	}

	@Test
	void clientSuppliedServerFieldsAreIgnored() throws Exception {
		String extras = "{\"name\":\"Trip\",\"id\":\"mine\",\"publicId\":\"mine\",\"groupId\":-1,"
				+ "\"createdAt\":\"2000-01-01T00:00:00Z\"}";

		String created = call(post("/api/groups").contentType(MediaType.APPLICATION_JSON).content(extras), 201);
		String group = read(created, "$.id");
		String added = call(post("/api/groups/" + group + "/people").contentType(MediaType.APPLICATION_JSON)
				.content(extras), 201);

		assertThat(group).isNotEqualTo("mine");
		assertThat(this.<String>read(created, "$.createdAt")).doesNotStartWith("2000");
		assertThat(this.<String>read(added, "$.createdAt")).doesNotStartWith("2000");
		assertThat(namesInDatabase(group)).containsExactly("Trip");
	}

	private String createGroup(String name) throws Exception {
		return read(call(body(post("/api/groups"), name), 201), "$.id");
	}

	private long addPerson(String group, String name) throws Exception {
		String added = call(body(post("/api/groups/" + group + "/people"), name), 201);
		return this.<Number>read(added, "$.id").longValue();
	}

	private String fetch(String path) throws Exception {
		return call(get(path), 200);
	}

	private String call(MockHttpServletRequestBuilder request, int expectedStatus) throws Exception {
		return mockMvc.perform(request).andExpect(status().is(expectedStatus)).andReturn().getResponse()
				.getContentAsString(StandardCharsets.UTF_8);
	}

	private <T> T read(String json, String path) {
		return JsonPath.read(json, path);
	}

	private List<String> namesInDatabase(String group) {
		return jdbc.queryForList("""
				select p.name from people p join groups g on g.id = p.group_id
				where g.public_id = ? order by p.id""", String.class, group);
	}

	private static String person(String group, long personId) {
		return "/api/groups/" + group + "/people/" + personId;
	}

	private static MockHttpServletRequestBuilder body(MockHttpServletRequestBuilder request, String name) {
		return request.contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"" + name + "\"}");
	}

}
