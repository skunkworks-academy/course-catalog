# Nine-pillar publication evidence contract

This is a structural gate for a future trusted publication service, not proof of
review or permission to publish. See [the course development standard](course-development-standard.md).

A release candidate must identify its canonical course ID and the immutable
40-character source commit SHA independently of the evidence record. The record
has schemaVersion 1, courseId, revision and pillars. Each of Learn, Teach,
Publish, Practice, Certify, Work, Connect, Partner and Manage must have an
approved decision, a reviewer identifier and non-empty distinct repository-relative
evidence paths. Each pillar must address its own requirements; a non-applicable
integration needs a reason in the reviewed evidence, not an omitted pillar.

Do not treat a self-declared approved decision, syntactically valid path or
reviewer identifier as verified. The future release caller must resolve the
source revision from a trusted build, verify reviewer identity and authority,
verify evidence existence and contents at that revision, enforce required
reviews and accessibility, rights, security, commercial and deployment gates.
It must reject untrusted or stale decisions and never expose private learner
evidence. The validator does not read the filesystem, verify identities or
publish courses. Its test data are synthetic and confer no real approvals.

Existing public and pilot courses are not modified or certified by this increment.
The CI job exercises structural, independent authority and Git retrieval contracts using synthetic fixtures. Before enabling this as a
mandatory production gate, inventory existing courses, implement independently
verified release evidence and protected publication orchestration, and test
negative cases against an isolated deployment target. Preserve historical
evidence and routes. Follow the official design system at
https://brand.skunkworks.africa/ for any later user-facing implementation.

## Independent authority contract (not yet connected to production)

`verifyReleaseEvidence(record, expected, authority)` first applies structural checks,
then requires server-owned `readApproval` and `readEvidence` readers. The approval
reader must derive current reviewer authority and decision from an independent,
protected approval store for the exact course, source revision and pillar. It
returns the reviewer identity, decision, reviewerAuthorized boolean and approved
path/SHA-256 pairs. The evidence reader must resolve each exact path from the
immutable Git revision (no symbolic links), verify its contents and release-safe
classification, and return courseId, revision, path, kind, releaseSafe and sha256.
Neither reader nor any approval or classification may be sourced from the
untrusted candidate record. The contract denies missing, stale, conflicting or
unavailable authority and checks every pillar. All fixtures are synthetic.

This increment does not install a trusted approval store, connect the Git retrieval adapter to production,
verify real reviewer identities, approve any course, or wire the production release
workflow. Production release orchestration must still bind trusted readers, check
revocation/freshness and prevent a time-of-check/time-of-use release race; the
existing structural workflow and public course availability remain unchanged.

## Immutable local Git evidence reader

`createGitEvidenceReader({repositoryPath, expected, classify})` in
`scripts/validate-nine-pillar-evidence-git.mjs` provides a local adapter for
a trusted, complete SHA-1 Git checkout. It binds course and commit at construction,
accepts literal repository-relative paths only, checks regular-file mode and
hashes committed bytes (not working-tree contents). Symlinks, missing objects,
oversized blobs (>1 MiB), Git replacement refs and mismatched queries cannot
satisfy the gate. It does not fetch remote objects. Classification must return
explicit true from a separate trusted safety decision bound to course, revision,
path, blob and SHA-256; no default approval exists. Use a controlled checkout
and trusted Git executable, not a repository or environment supplied by a learner.

Seven real temporary-Git-repository fixture tests cover these properties.
The adapter is not wired to production or an approval store; no course is
approved. Run the dedicated evidence-contract workflow before review.
