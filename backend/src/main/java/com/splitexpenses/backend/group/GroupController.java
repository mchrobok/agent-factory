package com.splitexpenses.backend.group;

import java.net.URI;
import java.time.Instant;
import java.util.List;

import com.splitexpenses.backend.person.PersonResponse;
import com.splitexpenses.backend.common.NameRequest;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/groups")
class GroupController {

	private final GroupService groupService;

	GroupController(GroupService groupService) {
		this.groupService = groupService;
	}

	@PostMapping
	ResponseEntity<CreatedGroupResponse> create(@Valid @RequestBody NameRequest request) {
		Group group = groupService.createGroup(request.name());
		CreatedGroupResponse body = new CreatedGroupResponse(group.publicId(), group.name(),
				"/g/" + group.publicId(), group.createdAt());
		return ResponseEntity.created(URI.create("/api/groups/" + group.publicId())).body(body);
	}

	@GetMapping("/{groupId}")
	GroupResponse get(@PathVariable String groupId) {
		GroupService.GroupWithPeople result = groupService.getGroup(groupId);
		Group group = result.group();
		return new GroupResponse(group.publicId(), group.name(), group.createdAt(),
				result.people().stream().map(PersonResponse::from).toList());
	}

	record CreatedGroupResponse(String id, String name, String shareUrl, Instant createdAt) {
	}

	record GroupResponse(String id, String name, Instant createdAt, List<PersonResponse> people) {
	}

}
