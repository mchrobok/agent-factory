package com.splitexpenses.backend.group;

import java.util.Optional;

import com.splitexpenses.backend.common.NotFoundException;
import org.springframework.data.repository.CrudRepository;

public interface GroupRepository extends CrudRepository<Group, Long> {

	Optional<Group> findByPublicId(String publicId);

	default Group getByPublicId(String publicId) {
		return findByPublicId(publicId).orElseThrow(() -> new NotFoundException("Group not found"));
	}

}
