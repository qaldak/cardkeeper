# Spec Delta

## ADDED Requirements

### Requirement: API errors carry no internal details
The system SHALL answer an unexpected error with 500 `internal_error` and a database outage with 503 `database_unavailable`, each with a fixed message and without driver, host, user or stack details; the details SHALL go to the log only.
Source: Code app/server/lib/api-errors.ts ("Unknown errors never leak their message"); decisions D-09, D-25 of add-chaos-tests (2026-12-17) | Origin: derived

#### Scenario: Unexpected error
- GIVEN a handler throws an error with the text "relation cards does not exist"
- WHEN the API answers
- THEN the answer is 500 `internal_error` with a fixed message that does not contain the text

#### Scenario: Database outage
- GIVEN the connection fails with a message that names the host `db` and the role `cardkeeper`
- WHEN the API answers
- THEN the answer is 503 `database_unavailable` and contains neither the host nor the role
