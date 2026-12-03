# Catalogue learner acceptance

This suite runs against the locally generated Docusaurus build, on desktop and
mobile Chromium. It verifies Shopify User Permissions access states, the six
independent assessments, historical fragments, evidence compatibility and export,
browser-storage failure, and formative assessment interaction.

Saved-evidence recovery checks also cover malformed JSON and record shapes,
foreign/unsupported metadata, duplicate or unknown task identifiers, invalid
field types, blocked reads and failed downloads. Rejected source text stays in
its original browser key and can be downloaded unchanged; normal save is paused
until the learner explicitly chooses to replace it. A changed source is checked
again before replacement. New entries remain exportable throughout recovery.

Both metadata-free saved records and recognised v1 records for the current
course remain compatible. A valid set of reordered entries is restored in the
course's canonical task order by stable task identifier, preserving each entry's
evidence and historical keys. Cross-course checks cover separate Shopify
permissions and store-operations records. All fixtures remain synthetic.

```sh
npm install --no-audit --no-fund
npm run build
npx playwright install --with-deps chromium
npm run test:browser
```

The existing catalogue build workflow runs these checks after validating the
rendered publication contract. Failure reports, screenshots and traces are retained
as short-lived CI artifacts. Tests fail rather than silently skip if Chromium is
unavailable.

All access decisions and evidence records are synthetic. Only local build assets
and the precisely mocked course-access request are allowed; all other remote
requests are blocked. These tests do not verify live Microsoft sign-in, backend
authorisation, real learner records, provider activation or the externally loaded
Academy brand shell. Production composition and publication remain owned by the
`skunkworks-academy/www` workflow.
