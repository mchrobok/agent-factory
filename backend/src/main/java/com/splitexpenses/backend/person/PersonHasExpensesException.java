package com.splitexpenses.backend.person;

/** Reserved for E3 (ADR-0007): a person with expenses cannot be removed. */
public class PersonHasExpensesException extends RuntimeException {

	public PersonHasExpensesException() {
		super("The person is involved in expenses and cannot be removed");
	}

}
