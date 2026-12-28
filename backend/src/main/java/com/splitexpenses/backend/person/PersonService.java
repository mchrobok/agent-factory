package com.splitexpenses.backend.person;

import java.util.List;

import com.splitexpenses.backend.common.NotFoundException;
import com.splitexpenses.backend.group.Group;
import com.splitexpenses.backend.group.GroupRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PersonService {

	private final GroupRepository groups;

	private final PersonRepository people;

	PersonService(GroupRepository groups, PersonRepository people) {
		this.groups = groups;
		this.people = people;
	}

	public List<Person> listPeople(String groupPublicId) {
		return people.findByGroupIdOrderById(groups.getByPublicId(groupPublicId).id());
	}

	public Person addPerson(String groupPublicId, String name) {
		return people.save(Person.create(groups.getByPublicId(groupPublicId).id(), name));
	}

	@Transactional
	public Person renamePerson(String groupPublicId, Long personId, String name) {
		return people.save(getMember(groupPublicId, personId).renamed(name));
	}

	@Transactional
	public void removePerson(String groupPublicId, Long personId) {
		Person person = getMember(groupPublicId, personId);
		// ADR-0007: from E3, throw PersonHasExpensesException here if the person has expenses.
		people.delete(person);
	}

	/** A person of another group is reported exactly like a missing one. */
	private Person getMember(String groupPublicId, Long personId) {
		Group group = groups.getByPublicId(groupPublicId);
		return people.findById(personId)
				.filter(person -> person.groupId().equals(group.id()))
				.orElseThrow(() -> new NotFoundException("Person not found"));
	}

}
