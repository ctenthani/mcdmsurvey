# Malawi Solar PV AHP Stakeholder Survey

Static research survey prepared for deployment on Netlify.

## Deploy on Netlify

1. Connect the project to a Git repository or deploy the extracted project with Netlify CLI. A drag-and-drop deploy cannot bundle the protected server-side function used by the live owner dashboard.
2. Netlify reads `netlify.toml`; the publish directory is `dist` and the functions directory is `netlify/functions`.
3. Add `NETLIFY_SITE_ID` and the secret `NETLIFY_ACCESS_TOKEN` under Site configuration → Environment variables, then redeploy.
4. After the first deployment, open **Forms** in the Netlify site dashboard and confirm that `ahp-survey` appears.
5. Enable form-submission notifications if required.
6. Submit at least two pilot records and verify all profile fields, `responses_json`, `weights_json` and `cr_json` in the Netlify Forms export.

## Site pages

- `index.html` — respondent questionnaire with live CR feedback and missing-response flags.
- `framework.html` — complete proposed unweighted framework for respondents, including all six dimensions, 27 subcriteria, definitions and source basis.
- `/owner/` — owner-only live analysis workspace. It retrieves `ahp-survey` submissions through a role-protected server-side function, refreshes every 15 seconds and retains CSV import as a backup.

The owner page aggregates accepted individual matrices by geometric mean, recalculates group CR, produces local and global weights, exports the weighted framework, and flags missing pairs or modules. The Netlify access token remains server-side and is never sent to the browser.

## Scientific behaviour

- Formal consistency ratio is calculated only after a matrix is complete.
- Incomplete matrices receive live triad-based preliminary feedback. A warning appears when a completed three-item cycle differs from its implied relationship by more than a factor of 2; this warning is diagnostic and is not reported as a formal CR.
- A respondent cannot continue while the completed matrix has CR greater than 0.10. Conflicting three-answer sets are explained using the actual recorded ratios; buttons focus each implicated comparison. A one-pair sensitivity pointer is an additional diagnostic, not proof of an erroneous response. No judgement is changed automatically.
- Weights retain row geometric means; CR now uses the converged Perron eigenvalue and Saaty's random indices: 0.90 (n=4), 1.12 (n=5), and 1.24 (n=6).
- Respondents select the more important item and an intensity from the 1–9 scale; reciprocal entries are generated automatically.
- Eligibility requires at least two years of relevant experience, current or recent sector involvement, a decision-making or advisory role, adequate time, and no relevant project-level conflict.
- All eligible respondents complete the dimension matrix. Within-dimension modules are assigned automatically according to their selected stakeholder group and domain expertise.
- A ? control beside every dimension and subcriterion displays its detailed Malawi-contextualised definition.
- The questionnaire displays an estimated completion time of 10–15 minutes for every stakeholder group, revised following the researcher’s pilot feedback. It explains that reviewing answers may take longer. Comparison counts and module assignments are unchanged.

## Data protection

The site stores an unfinished draft in the respondent's browser. Submitted data is handled by Netlify Forms. Configure access, retention and deletion settings to match the approved research protocol and participant information sheet.

## Audit release: 14 December 2026

Respondent and owner calculations share `dist/consistency.js`. Owner aggregation recalculates CR from raw answers rather than trusting submitted CR, and de-duplicates retries with the same submission ID. Existing draft keys and legacy answer codes are retained. Only assigned answers are submitted. Partial choices survive draft reloads; clearing a choice updates the consistency feedback immediately. The CR method is recorded in JSON backups and the instrument version is `2026.12.14-v4`.

Run `npm test` for calculation, conflict, eligibility, assigned-route, draft and submission regressions. `npm run build` rebuilds the existing identity bundle. The application itself is plain JavaScript in `dist`.

See `docs/expert-readiness-audit.md` for release evidence and remaining research launch requirements.

## Automatic respondent numbering

New drafts request a read-only serial code such as `MWPV-000001` from `/.netlify/functions/respondent-code`. A site-wide Netlify Blobs registry changes the counter and draft allocation atomically using ETags. Its strong-consistency store survives deployments. The request UUID is stored with the local draft, so reloading or retrying retrieves the same code. A new response receives a new number; abandoned drafts can leave gaps. The sequence is not the count of completed participants. Existing codes are preserved and clearing received survey forms does not reset or reuse numbers. No additional API credential is required for the native Netlify function.

The regression suite also tests 32 simultaneous allocations, duplicate requests, retries, invalid requests and persistence.

## Novice respondent review — version 2026.12.14-v5

Respondents finish a section before seeing review requests. The page then focuses one named question, showing its existing answer and a concrete revision on the allowed 1–9 scale. Candidates are ranked by the reduction in the full matrix CR, with smaller changes breaking ties. No value is altered unless the respondent accepts the suggestion or chooses their own answer. They can also keep that answer and review another question. The CR threshold and geometric-mean weighting method are unchanged. Calculations and supporting comparisons are available in collapsed details.

All guided changes retain the original and revised values, question key, timestamp and source in `revision_log_json` and JSON backups. Manual revisions are also logged. These fields allow researchers to distinguish assisted revisions in the analysis; a lower CR is not evidence that a substantive priority is objectively correct.

`node scripts/preview.cjs` serves an isolated local preview with a mock respondent code and production submissions disabled.

## Study introduction and MUBAS identity

The questionnaire and public preview share `dist/study-information.js`, with the study purpose, participation instructions, voluntary participation and researcher contact. The user confirmed the researcher details as Chifundo Tenthani, MUBAS, ctenthani@mubas.ac.mw. The existing study topic is retained; no degree programme, supervisor or ethics approval is asserted. Staff-profile source: https://publications.mubas.ac.mw/researcher/ctenthani-at-mubasacmw.

The MUBAS emblem is bundled at `dist/assets/mubas-logo.png`, copied unchanged from the user's `D:/Downloads/MUBAS LOGO.png`. It was visually checked against the university identity. The layout uses a blue, gold and white palette with accessible logo text. Researcher details are shown before consent, with answering help collapsed by default.

## Invitation register

The owner workspace includes a private invitation register stored in the site-wide `mcdm-invitations` Netlify Blobs store. Contact details are separate from Netlify Forms response data. Each invitation reserves an automatic respondent code and a random personal URL fragment. Participants are told that the researcher can link that code to the contact register. General-link responses are not retrospectively attributed to a person.

The register checks verified submissions to calculate completion. It blocks email preparation and sending if the response is present, or if the feed is unavailable/truncated and no matching response can be verified. It records prepared emails separately from messages explicitly marked sent by the owner. The email-app route requires the owner to select their MUBAS sending account and click Send in that app; the website cannot verify mailbox delivery.

For optional direct sending, configure `RESEND_API_KEY` and `SURVEY_EMAIL_FROM` (exactly `Chifundo Tenthani <ctenthani@mubas.ac.mw>` or `ctenthani@mubas.ac.mw`) in Netlify Functions environment variables and redeploy. The MUBAS domain must first be authorised and verified with the email provider, which may require university IT. Never put secrets in the repository. The app does not claim a MUBAS connection until these variables are present; the provider can still reject sending if domain verification is incomplete. Accepted API messages are labelled provider accepted, not inbox delivered. Direct sends use a 24-hour contact guard, a short send lock and a daily per-contact/purpose idempotency key. No invitation emails are sent automatically when adding contacts.

A personal link identifies an invitation rather than authenticating a person's identity. Ask invitees not to forward it. Contact-trail CSV exports contain personal information and should remain in the researcher's protected storage. The register supports up to 2,000 contacts. Public respondent-code requests resolve only the code, never names or email addresses.

The owner APIs verify cookie sessions against Netlify Identity when no verified edge user is supplied. The legacy invitation function uses explicit server credentials for the authoritative Blobs API because `connectLambda` does not provide the uncached URL required by strong edge reads. Selected deletion validates IDs against the survey's paginated verified/spam lists; it does not use an unsupported individual-submission GET endpoint. All IDs are validated before any deletion.

Instrument version 2026.12.16-v6 adds respondent-selected expertise sections (one or more), with stakeholder defaults suggested initially. All respondents still complete the main dimensions. Only selected sections enter submissions/aggregation. The exact invitation wording is generated centrally for email-app drafts and direct provider sends.

As of 2026-12-16, invitation delivery uses the fixed sender `Chifundo Tenthani - MUBAS <research@nsanja.app>` and Reply-To `ctenthani@mubas.ac.mw`, replacing the previous optional MUBAS sender configuration. Configure a `RESEND_API_KEY` authorised for the verified `nsanja.app` domain in the production Functions context, then redeploy. `SURVEY_EMAIL_FROM` is no longer used. Owners send invitations/reminders inside the workspace; no email-app step is required when the key is configured.
