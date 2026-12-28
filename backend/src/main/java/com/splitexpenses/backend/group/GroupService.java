package com.splitexpenses.backend.group;

import java.util.List;

import com.splitexpenses.backend.person.Person;
import com.splitexpenses.backend.person.PersonRepository;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.stereotype.Service;

@Service
public class GroupService {

	private static final int MAX_ATTEMPTS = 3;

	private final GroupRepository groups;

	private final PersonRepository people;

	private final PublicIdGenerator publicIds;

	GroupService(GroupRepository groups, PersonRepository people, PublicIdGenerator publicIds) {
		this.groups = groups;
		this.people = people;
		this.publicIds = publicIds;
	}

	// Not transactional: a failed insert would abort the Postgres transaction and block the retry.
	public Group createGroup(String name) {
		for (int attempt = 1;; attempt++) {
			try {
				return groups.save(Group.create(publicIds.generate(), name));
			}
			catch (DuplicateKeyException collision) {
				if (attempt == MAX_ATTEMPTS) {
					throw collision;
				}
			}
		}
	}

	public GroupWithPeople getGroup(String publicId) {
		Group group = groups.getByPublicId(publicId);
		return new GroupWithPeople(group, people.findByGroupIdOrderById(group.id()));
	}

	public record GroupWithPeople(Group group, List<Person> people) {
	}

}
