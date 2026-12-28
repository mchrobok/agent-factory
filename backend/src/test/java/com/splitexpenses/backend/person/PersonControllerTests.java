package com.splitexpenses.backend.person;

import static com.splitexpenses.backend.web.ProblemAssertions.problem;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.List;

import com.splitexpenses.backend.common.NotFoundException;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

@WebMvcTest(PersonController.class)
class PersonControllerTests {

	private static final Instant CREATED = Instant.parse("2026-01-02T03:04:05.123456Z");

	private static final String PEOPLE = "/api/groups/pub-1/people";

	@Autowired
	private MockMvc mockMvc;

	@MockitoBean
	private PersonService personService;

	@Test
	void listReturnsEmptyArray() throws Exception {
		when(personService.listPeople("pub-1")).thenReturn(List.of());

		mockMvc.perform(get(PEOPLE)).andExpect(status().isOk()).andExpect(content().json("[]"));
	}

	@Test
	void listReturnsPeople() throws Exception {
		when(personService.listPeople("pub-1")).thenReturn(List.of(person(1L, "Anna"), person(2L, "Ben")));

		mockMvc.perform(get(PEOPLE))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.length()").value(2))
				.andExpect(jsonPath("$[0].length()").value(3))
				.andExpect(jsonPath("$[1].name").value("Ben"));
	}

	@Test
	void listUnknownGroupIsNotFound() throws Exception {
		when(personService.listPeople("pub-1")).thenThrow(new NotFoundException("Group not found"));

		mockMvc.perform(get(PEOPLE)).andExpect(problem(404));
	}

	@Test
	void addReturnsCreatedPerson() throws Exception {
		when(personService.addPerson("pub-1", "Anna")).thenReturn(person(1L, "Anna"));

		mockMvc.perform(body(post(PEOPLE), json(" Anna ")))
				.andExpect(status().isCreated())
				.andExpect(jsonPath("$.length()").value(3))
				.andExpect(jsonPath("$.id").value(1))
				.andExpect(jsonPath("$.name").value("Anna"))
				.andExpect(jsonPath("$.createdAt").value(CREATED.toString()));
	}

	@Test
	void addAcceptsNameOfMaximumLength() throws Exception {
		String name = "a".repeat(100);
		when(personService.addPerson("pub-1", name)).thenReturn(person(1L, name));

		mockMvc.perform(body(post(PEOPLE), json(name))).andExpect(status().isCreated());
	}

	@ParameterizedTest
	@ValueSource(strings = { "{\"name\":\"\"}", "{\"name\":\"   \"}", "{\"name\":\"\\t\\n\"}", "{\"name\":null}",
			"{}" })
	void addAndRenameRejectBlankNames(String body) throws Exception {
		mockMvc.perform(body(post(PEOPLE), body)).andExpect(problem(400));
		mockMvc.perform(body(patch(PEOPLE + "/1"), body)).andExpect(problem(400));

		verifyNoInteractions(personService);
	}

	@Test
	void addAndRenameRejectTooLongName() throws Exception {
		String body = json("a".repeat(101));

		mockMvc.perform(body(post(PEOPLE), body)).andExpect(problem(400));
		mockMvc.perform(body(patch(PEOPLE + "/1"), body)).andExpect(problem(400));

		verifyNoInteractions(personService);
	}

	@Test
	void renameRejectsControlCharacterInName() throws Exception {
		mockMvc.perform(body(patch(PEOPLE + "/1"), json("A\\u0000"))).andExpect(problem(400));

		verifyNoInteractions(personService);
	}

	@Test
	void addToUnknownGroupIsNotFound() throws Exception {
		when(personService.addPerson("pub-1", "Anna")).thenThrow(new NotFoundException("Group not found"));

		mockMvc.perform(body(post(PEOPLE), json("Anna"))).andExpect(problem(404));
	}

	@Test
	void renameReturnsPerson() throws Exception {
		when(personService.renamePerson("pub-1", 1L, "Ania")).thenReturn(person(1L, "Ania"));

		mockMvc.perform(body(patch(PEOPLE + "/1"), json("Ania")))
				.andExpect(status().isOk())
				.andExpect(jsonPath("$.id").value(1))
				.andExpect(jsonPath("$.name").value("Ania"));
	}

	@ParameterizedTest
	@ValueSource(strings = { "Group not found", "Person not found" })
	void renameMissingIsNotFound(String message) throws Exception {
		when(personService.renamePerson("pub-1", 1L, "Ania")).thenThrow(new NotFoundException(message));

		mockMvc.perform(body(patch(PEOPLE + "/1"), json("Ania"))).andExpect(problem(404));
	}

	@Test
	void removeReturnsNoContent() throws Exception {
		mockMvc.perform(delete(PEOPLE + "/1")).andExpect(status().isNoContent()).andExpect(content().string(""));

		verify(personService).removePerson("pub-1", 1L);
	}

	@ParameterizedTest
	@ValueSource(strings = { "Group not found", "Person not found" })
	void removeMissingIsNotFound(String message) throws Exception {
		doThrow(new NotFoundException(message)).when(personService).removePerson("pub-1", 1L);

		mockMvc.perform(delete(PEOPLE + "/1")).andExpect(problem(404));
	}

	@ParameterizedTest
	@ValueSource(strings = { "abc", "99999999999999999999" })
	void malformedPersonIdIsBadRequest(String personId) throws Exception {
		mockMvc.perform(body(patch(PEOPLE + "/" + personId), json("Ania"))).andExpect(problem(400));
		mockMvc.perform(delete(PEOPLE + "/" + personId)).andExpect(problem(400));

		verifyNoInteractions(personService);
	}

	// Reserved contract (ADR-0007): nothing throws this before E3.
	@Test
	void personWithExpensesIsConflict() throws Exception {
		doThrow(new PersonHasExpensesException()).when(personService).removePerson("pub-1", 1L);

		mockMvc.perform(delete(PEOPLE + "/1"))
				.andExpect(status().isConflict())
				.andExpect(content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON))
				.andExpect(jsonPath("$.status").value(409))
				.andExpect(jsonPath("$.title").value("Person has expenses"))
				.andExpect(jsonPath("$.code").value("PERSON_HAS_EXPENSES"))
				.andExpect(jsonPath("$.detail").isNotEmpty());
	}

	private static Person person(Long id, String name) {
		return new Person(id, 7L, name, CREATED);
	}

	private static MockHttpServletRequestBuilder body(MockHttpServletRequestBuilder request, String body) {
		return request.contentType(MediaType.APPLICATION_JSON).content(body);
	}

	private static String json(String name) {
		return "{\"name\":\"" + name + "\"}";
	}

}
