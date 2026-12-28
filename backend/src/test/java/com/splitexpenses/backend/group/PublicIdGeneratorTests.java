package com.splitexpenses.backend.group;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.Base64;
import java.util.List;
import java.util.stream.Stream;

import org.junit.jupiter.api.Test;

class PublicIdGeneratorTests {

	@Test
	void idsAreDistinctUrlSafeAndCarry128Bits() {
		PublicIdGenerator generator = new PublicIdGenerator();

		List<String> ids = Stream.generate(generator::generate).limit(1000).toList();

		assertThat(ids).doesNotHaveDuplicates().allSatisfy(id -> {
			assertThat(id).matches("^[A-Za-z0-9_-]{22,}$");
			assertThat(Base64.getUrlDecoder().decode(id)).hasSizeGreaterThanOrEqualTo(16);
		});
	}

}
