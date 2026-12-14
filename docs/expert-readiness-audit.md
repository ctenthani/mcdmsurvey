# Expert-input readiness audit — 14 December 2026

## Outcome

The instrument needed changes before an expert pilot. The revised release provides actionable consistency feedback and corrects the shared CR calculation. It is ready for a small supervised pilot, subject to confirming the participant information and the live receipt/export path below. This is a software audit, not approval of the research protocol or validation of the framework's content.

## Findings addressed

1. The old CR used a lambda approximation from geometric-mean priorities. The shared module now converges to the Perron eigenvalue for CR, while retaining geometric-mean weights and the existing RI values. A reciprocal 4×4 example agrees with independently calculated NumPy results: lambda = 6.67474735409008; CR = 0.9906471681815111. Existing submitted records are not rewritten; the owner view recalculates results from raw answers under the corrected method.
2. Old feedback named a mismatch without explaining the actual relationship. The respondent now sees up to three ranked conflicting triads with comparison numbers, chosen priorities, the relationship implied by two answers, and a fold mismatch. Every implicated answer has its own review button and focusable target. An incomplete matrix has no formal CR. A preliminary mismatch above 2× remains a heuristic, not a separate acceptance threshold.
3. Feedback does not identify one answer as objectively wrong or force a suggested replacement. Experts can revisit any implicated comparison. The existing protocol still requires completed assigned matrices with CR ≤ 0.10; considered judgements should not be changed merely to pass. The study team should decide how to handle experts who cannot meet that threshold and record that policy in its protocol.
4. Clearing an intensity previously left stale feedback and could lose a partially selected direction. Partial choices now persist and the section is recalculated immediately. Profile text entry no longer rerenders the field on blur and steals the next input's focus. Browser storage failures are reported without breaking the survey.
5. Final review incorrectly claimed all seven matrices were mandatory. It now names the actual assigned count, with correct section numbering. Routes for all five stakeholder groups retain their original modules and advertised comparison counts.
6. Owner analysis previously trusted reported CR, including malformed/empty values. It now recomputes CR before accepting a matrix. Repeated submission IDs are counted once. Submission retries retain an ID, retain answers on failure, check consent/eligibility again, and export only assigned answers. JSON backups retain the calculation method and consent.

## Verified

- 18 automated tests: independent numerical reference, consistent/invalid/incomplete matrices, reciprocal and legacy codes, conflict explanation and three pointers, correction/unlocking, clearing/reloading partial choices, five stakeholder routes, consent/eligibility, storage failure, mocked submission failure/retry/success, owner CR validation, deduplication and anonymous feed access.
- Browser, local test only: eligible academic route, three contradictory comparisons, all three review buttons, focus/scroll to comparison 2, correction removing the conflict, complete consistent dimension matrix, and transition to Technical module. No trial response was submitted to production.
- Live Netlify Forms: detection enabled, one active form named `ahp-survey`; currently no received submissions listed. Existing history says last submission September 21. Owner endpoint returns 403 anonymously, owner page returns 401 anonymously, public preview returns 200.
- Build passed. No new production responses were created or deleted.

## Before full expert recruitment

- Add or provide the approved participant information sheet: investigator/study institution, research contact, intended data use, retention period, withdrawal arrangements and relevant approval details. These were not visible on the public start screen, and no values were invented during this audit.
- Complete a clearly labelled pilot submission with the researcher's approval, verify that Netlify stores every profile field, raw answers, assigned modules, weights, CR, version and submission ID, then verify owner retrieval and CSV export. Mocked transport tests and form detection cannot establish that end-to-end receipt succeeds. The owner dashboard requires a separate signed-in owner session for that final check.
- Pilot with a few intended experts to confirm comprehension, domain/module assignments and completion-time estimates. The technical tests do not establish content validity, appropriate eligibility rules or representativeness.

## Follow-up: simpler review for respondents without AHP knowledge

Version `2026.12.14-v5` supersedes the three-conflict presentation described above. It presents one targeted question after a section is complete, brings it into view, and offers a concrete allowed-scale revision, an inline manual answer choice, and an option to keep the answer while reviewing another. Supporting comparisons and CR are behind optional disclosures. Suggested values are selected for reducing full-matrix CR, and require explicit respondent acceptance. Original/revised values and the source of each revision are retained in the response and backup. The protocol threshold remains unchanged. Browser testing confirmed exact-field updates and persistence after reload; no research response was submitted during testing.

## Follow-up: introduction and MUBAS branding

The study purpose, participation tasks, approximate duration, voluntary participation and confirmed researcher name, institution and contact now appear before consent. MUBAS branding has been added to the questionnaire and related pages. The previous missing-contact finding is addressed. The retention policy, applicable research approval information and live pilot receipt/export checks still require the research team's confirmation; these were not invented.
