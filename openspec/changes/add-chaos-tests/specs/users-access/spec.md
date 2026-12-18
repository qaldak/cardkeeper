# Spec Delta

## MODIFIED Requirements

### Requirement: Pages lead to the sign-in without a login
The system SHALL redirect a page of the interface to `/login` when the session check answers 401, for pages other than `/` with the target in `next`; any other failure of the check (503, no answer) SHALL NOT sign the user out.
Source: Code app/app/middleware/auth.global.ts; User instruction 2026-10-07 14:46, 2026-12-17; decisions D-02, D-10, D-18 of add-chaos-tests | Origin: user requirement

#### Scenario: Page without login
- GIVEN no login
- WHEN a page of the interface is opened
- THEN the system leads to `/login`, for `/cards/5` with `next=/cards/5`

#### Scenario: Database not reachable
- GIVEN a signed-in user and the database is not reachable
- WHEN the user opens another page
- THEN the user stays signed in and sees the text for `database_unavailable` instead of the sign-in page

#### Scenario: No answer
- GIVEN a signed-in user and the app does not answer
- WHEN the page becomes visible again
- THEN nothing changes and the user stays signed in
