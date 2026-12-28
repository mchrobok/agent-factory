package com.splitexpenses.backend.person;

import java.util.List;

import com.splitexpenses.backend.common.NameRequest;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/groups/{groupId}/people")
class PersonController {

	private final PersonService personService;

	PersonController(PersonService personService) {
		this.personService = personService;
	}

	@GetMapping
	List<PersonResponse> list(@PathVariable String groupId) {
		return personService.listPeople(groupId).stream().map(PersonResponse::from).toList();
	}

	@PostMapping
	@ResponseStatus(HttpStatus.CREATED)
	PersonResponse add(@PathVariable String groupId, @Valid @RequestBody NameRequest request) {
		return PersonResponse.from(personService.addPerson(groupId, request.name()));
	}

	@PatchMapping("/{personId}")
	PersonResponse rename(@PathVariable String groupId, @PathVariable Long personId,
			@Valid @RequestBody NameRequest request) {
		return PersonResponse.from(personService.renamePerson(groupId, personId, request.name()));
	}

	@DeleteMapping("/{personId}")
	@ResponseStatus(HttpStatus.NO_CONTENT)
	void remove(@PathVariable String groupId, @PathVariable Long personId) {
		personService.removePerson(groupId, personId);
	}

}
