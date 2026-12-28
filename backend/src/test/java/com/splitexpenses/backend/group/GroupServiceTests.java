package com.splitexpenses.backend.group;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.splitexpenses.backend.person.PersonRepository;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DuplicateKeyException;

class GroupServiceTests {

	private final GroupRepository groups = mock(GroupRepository.class);

	private final PublicIdGenerator publicIds = mock(PublicIdGenerator.class);

	private final GroupService service = new GroupService(groups, mock(PersonRepository.class), publicIds);

	@Test
	void publicIdCollisionIsRetriedWithNewId() {
		when(publicIds.generate()).thenReturn("taken", "free");
		when(groups.save(any())).thenThrow(new DuplicateKeyException("public_id"))
				.thenAnswer(invocation -> invocation.getArgument(0));

		assertThat(service.createGroup("Trip").publicId()).isEqualTo("free");
	}

	@Test
	void repeatedCollisionsGiveUp() {
		when(publicIds.generate()).thenReturn("taken");
		when(groups.save(any())).thenThrow(new DuplicateKeyException("public_id"));

		assertThatThrownBy(() -> service.createGroup("Trip")).isInstanceOf(DuplicateKeyException.class);
		verify(groups, times(3)).save(any());
	}

}
