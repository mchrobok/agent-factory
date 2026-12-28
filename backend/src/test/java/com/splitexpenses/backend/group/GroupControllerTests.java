package com.splitexpenses.backend.group;

import static com.splitexpenses.backend.web.ProblemAssertions.problem;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.List;

import com.splitexpenses.backend.common.NotFoundException;
import com.splitexpenses.backend.person.Person;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

@WebMvcTest(GroupController.class)
class GroupControllerTests {

	private static final Instant CREATED = Instant.parse("2026-01-02T03:04:05.123456Z");

	@Autowired
	private MockMvc mockMvc;

	@MockitoBean
	private GroupService groupService;

	@Test
	void createReturnsCreatedGroup() throws Exception {
		stubCreate("Trip");

		create("{\"name\":\"Trip\"}")
				.andExpect(status().isCreated())
				.andExpect(header().string("Location", "/api/groups/pub-1"))
				.andExpect(jsonPath("$.length()").value(4))
				.andExpect(jsonPath("$.id").value("pub-1"))
				.andExpect(jsonPath("$.name").value("Trip"))
				.andExpect(jsonPath("$.shareUrl").value("/g/pub-1"))
				.andExpect(jsonPath("$.createdAt").value(CREATED.toString()));
	}

	@ParameterizedTest
	@ValueSource(strings = { "{\"name\":\"\"}", "{\"name\":\"   \"}", "{\"name\":\"\\t\\n\"}", "{\"name\":null}",
			"{}", "{\"name\":", "" })
	void createRejectsInvalidBody(String body) throws Exception {
		create(body).andExpect(problem(400));

		verifyNoInteractions(groupService);
	}

	@Test
	void createRejectsTooLongName() throws Exception {
		create(json("a".repeat(101))).andExpect(problem(400));

		verifyNoInteractions(groupService);
	}

	@Test
	void createRejectsControlCharacterInName() throws Exception {
		create(json("A\\u0000")).andExpect(problem(400));

		verifyNoInteractions(groupService);
	}

	@ParameterizedTest
	@ValueSource(ints = { 1, 100 })
	void createAcceptsBoundaryLengths(int length) throws Exception {
		stubCreate("a".repeat(length));

		create(json("a".repeat(length))).andExpect(status().isCreated());
	}

	@Test
	void createTrimsName() throws Exception {
		stubCreate("Trip");

		create(json("  Trip  ")).andExpect(status().isCreated()).andExpect(jsonPath("$.name").value("Trip"));

		verify(groupService).createGroup("Trip");
	}

	@Test
	void createTrimsBeforeCheckingSize() throws Exception {
		stubCreate("a".repeat(100));

		create(json("  " + "a".repeat(100) + "  ")).andExpect(status().isCreated());
	}

	@Test
	void createRejectsOtherContentType() throws Exception {
		mockMvc.perform(post("/api/groups").contentType(MediaType.TEXT_PLAIN).content("Trip"))
				.andExpect(problem(415));

		verifyNoInteractions(groupService);
	}

	@Test
	void getReturnsGroupWithoutPeople() throws Exception {
		when(groupService.getGroup("pub-1")).thenReturn(groupWithPeople(List.of()));

		mockMvc.perform(get("/api/groups/pub-1"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(4))
				.andExpect(jsonPath("$.id").value("pub-1"))
				.andExpect(jsonPath("$.name").value("Trip"))
				.andExpect(jsonPath("$.createdAt").value(CREATED.toString()))
				.andExpect(jsonPath("$.people").isArray())
				.andExpect(jsonPath("$.people").isEmpty());
	}

	@Test
	void getReturnsPeopleInServiceOrder() throws Exception {
		when(groupService.getGroup("pub-1")).thenReturn(groupWithPeople(
				List.of(new Person(1L, 7L, "Anna", CREATED), new Person(2L, 7L, "Ben", CREATED))));

		mockMvc.perform(get("/api/groups/pub-1"))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.people.length()").value(2))
				.andExpect(jsonPath("$.people[0].length()").value(3))
				.andExpect(jsonPath("$.people[0].id").value(1))
				.andExpect(jsonPath("$.people[0].name").value("Anna"))
				.andExpect(jsonPath("$.people[1].name").value("Ben"));
	}

	@Test
	void getUnknownGroupIsNotFound() throws Exception {
		when(groupService.getGroup("nope")).thenThrow(new NotFoundException("Group not found"));

		mockMvc.perform(get("/api/groups/nope")).andExpect(problem(404));
	}

	private void stubCreate(String name) {
		when(groupService.createGroup(name)).thenReturn(new Group(7L, "pub-1", name, CREATED));
	}

	private static GroupService.GroupWithPeople groupWithPeople(List<Person> people) {
		return new GroupService.GroupWithPeople(new Group(7L, "pub-1", "Trip", CREATED), people);
	}

	private ResultActions create(String body) throws Exception {
		return mockMvc.perform(post("/api/groups").contentType(MediaType.APPLICATION_JSON).content(body));
	}

	private static String json(String name) {
		return "{\"name\":\"" + name + "\"}";
	}

}
