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
The CI job exercises the structural contract only. Before enabling this as a
mandatory production gate, inventory existing courses, implement independently
verified release evidence and protected publication orchestration, and test
negative cases against an isolated deployment target. Preserve historical
evidence and routes. Follow the official design system at
https://brand.skunkworks.africa/ for any later user-facing implementation.
