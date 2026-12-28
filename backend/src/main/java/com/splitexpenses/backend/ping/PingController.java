package com.splitexpenses.backend.ping;

import java.time.Instant;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class PingController {

	@GetMapping("/api/ping")
	PingResponse ping() {
		return new PingResponse("ok", "split-expenses-backend", Instant.now());
	}

	record PingResponse(String status, String service, Instant time) {
	}

}
