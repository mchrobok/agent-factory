package com.splitexpenses.backend.group;

import java.security.SecureRandom;
import java.util.Base64;

import org.springframework.stereotype.Component;

/** Non-guessable, URL-safe group ids: 128 random bits (ADR-0006). */
@Component
class PublicIdGenerator {

	private static final int BYTES = 16;

	private final SecureRandom random = new SecureRandom();

	String generate() {
		byte[] bytes = new byte[BYTES];
		random.nextBytes(bytes);
		return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
	}

}
