# Spec Delta

## MODIFIED Requirements

### Requirement: Error translation
The system SHALL deliver API errors with a stable code that the interface translates through `errors.<code>` in German and English; unknown codes SHALL show a general message, `upstream_rate_limited` and `database_unavailable` own texts, a call without any answer a no-connection text.
Source: User instruction 2026-10-10 21:15, 2026-12-17; code app/app/composables/useApiError.ts; decisions D-02, D-14 of add-chaos-tests | Origin: user requirement

#### Scenario: Unknown code
- GIVEN the API delivers an unknown code
- WHEN the error is shown
- THEN the general message appears

#### Scenario: Database not reachable
- GIVEN the overview is shown and the database goes away
- WHEN the user changes a filter
- THEN the overview shows the text for `database_unavailable` in the language of the interface

#### Scenario: No connection to the app
- GIVEN the browser cannot reach the app
- WHEN the user saves a change
- THEN the text for no connection to the app appears and the page stays as it is

### Requirement: Error page
The system SHALL show an error page with the status, the text of the error code and a back button on an error; for `database_unavailable` it SHALL offer a button that loads the page again instead of the back button.
Source: Code app/app/error.vue; User instruction 2026-12-17 (chaos tests), decision D-10 of add-chaos-tests | Origin: user requirement

#### Scenario: Error
- GIVEN an unknown page is requested
- WHEN the page appears
- THEN there is a button back

#### Scenario: Reload during a database outage
- GIVEN a signed-in user and the database is not reachable
- WHEN the user reloads a card page
- THEN the error page shows the text for `database_unavailable` and a button to try again

#### Scenario: Trying again after the outage
- GIVEN the error page for `database_unavailable` and the database is back
- WHEN the user presses the button to try again
- THEN the same page loads without a new login
