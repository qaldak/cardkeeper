# Spec Delta

## MODIFIED Requirements

### Requirement: Reachability and limit
The system SHALL report an unreachable card database or one without an answer within 10 seconds as 502 `upstream_unreachable`, an unexpected answer as 502 `upstream_invalid_response` and a limit of requests as 429 `upstream_rate_limited`.
Source: User instruction 2026-10-10 21:15, 2026-12-17 (network loss); code app/server/tcg/ygo/adapter.ts, tcgdex/adapter.ts; decision D-14 of add-chaos-tests | Origin: user requirement

#### Scenario: Limit
- GIVEN TCGdex refuses further requests
- WHEN a card is updated
- THEN 429 `upstream_rate_limited` is returned

#### Scenario: Network down
- GIVEN the card database refuses the connection
- WHEN a card is searched
- THEN 502 `upstream_unreachable` is returned

#### Scenario: No answer
- GIVEN the card database accepts the connection but does not answer
- WHEN a card is searched
- THEN 502 `upstream_unreachable` is returned after 10 seconds
