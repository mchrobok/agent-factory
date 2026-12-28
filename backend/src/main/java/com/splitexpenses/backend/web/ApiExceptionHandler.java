package com.splitexpenses.backend.web;

import com.splitexpenses.backend.common.NotFoundException;
import com.splitexpenses.backend.person.PersonHasExpensesException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ProblemDetail;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

/** Application errors; framework errors are covered by spring.mvc.problemdetails.enabled. */
@RestControllerAdvice
public class ApiExceptionHandler {

	@ExceptionHandler(NotFoundException.class)
	ProblemDetail notFound(NotFoundException exception) {
		return ProblemDetail.forStatusAndDetail(HttpStatus.NOT_FOUND, exception.getMessage());
	}

	@ExceptionHandler(PersonHasExpensesException.class)
	ProblemDetail personHasExpenses(PersonHasExpensesException exception) {
		ProblemDetail problem = ProblemDetail.forStatusAndDetail(HttpStatus.CONFLICT, exception.getMessage());
		problem.setTitle("Person has expenses");
		problem.setProperty("code", "PERSON_HAS_EXPENSES");
		return problem;
	}

}
