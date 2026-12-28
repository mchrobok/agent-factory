package com.splitexpenses.backend.group;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;
import java.util.UUID;

import com.splitexpenses.backend.AbstractIntegrationTest;
import org.flywaydb.core.Flyway;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.jdbc.core.JdbcTemplate;

class GroupSchemaIntegrationTests extends AbstractIntegrationTest {

	@Autowired
	private JdbcTemplate jdbc;

	@Autowired
	private Flyway flyway;

	@Autowired
	private GroupRepository groups;

	@Test
	void groupsPeopleMigrationIsApplied() {
		assertThat(jdbc.queryForMap(
				"select description, type, success from flyway_schema_history where version = '2'"))
				.containsEntry("description", "groups people")
				.containsEntry("type", "SQL")
				.containsEntry("success", true);
		assertThat(flyway.info().pending()).isEmpty();
	}

	@Test
	void allColumnsAreNotNullAndGroupIdIsIndexed() {
		assertThat(jdbc.queryForList("""
				select column_name from information_schema.columns
				where table_name in ('groups', 'people') and is_nullable = 'YES'""", String.class)).isEmpty();
		assertThat(jdbc.queryForList("select indexdef from pg_indexes where tablename = 'people'", String.class))
				.anySatisfy(definition -> assertThat(definition).endsWith("(group_id)"));
	}

	@Test
	void createdAtDefaultsAndLongNamesAreRejected() {
		long groupId = insertGroup(randomId());

		assertThat(jdbc.queryForObject("select created_at is not null from groups where id = ?", Boolean.class,
				groupId)).isTrue();
		assertThatThrownBy(() -> insertPerson(groupId, "a".repeat(101)))
				.isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void duplicatePublicIdIsRejected() {
		String publicId = randomId();
		insertGroup(publicId);

		assertThatThrownBy(() -> insertGroup(publicId)).isInstanceOf(DuplicateKeyException.class);
		// GroupService retries on exactly this type.
		assertThatThrownBy(() -> groups.save(Group.create(publicId, "Trip")))
				.isInstanceOf(DuplicateKeyException.class);
	}

	@Test
	void personNeedsExistingGroup() {
		assertThatThrownBy(() -> insertPerson(-1, "Anna")).isInstanceOf(DataIntegrityViolationException.class);
	}

	@Test
	void deletingGroupCascadesToItsPeopleOnly() {
		long deleted = insertGroup(randomId());
		long kept = insertGroup(randomId());
		insertPerson(deleted, "Anna");
		insertPerson(kept, "Ben");

		jdbc.update("delete from groups where id = ?", deleted);

		assertThat(peopleOf(deleted)).isEmpty();
		assertThat(peopleOf(kept)).containsExactly("Ben");
	}

	private static String randomId() {
		return UUID.randomUUID().toString();
	}

	private long insertGroup(String publicId) {
		return jdbc.queryForObject("insert into groups (public_id, name) values (?, 'Trip') returning id",
				Long.class, publicId);
	}

	private void insertPerson(long groupId, String name) {
		jdbc.update("insert into people (group_id, name) values (?, ?)", groupId, name);
	}

	private List<String> peopleOf(long groupId) {
		return jdbc.queryForList("select name from people where group_id = ?", String.class, groupId);
	}

}
