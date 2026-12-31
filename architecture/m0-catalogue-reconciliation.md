# M0: course catalogue ownership and reconciliation (1 January 2027)

**Review only.** No publication, enrolment, access or redirect changes are authorised by this inventory. The existing source manifest remains unmodified; missing release states are unknown, not implicitly published.

- Source: current course-catalog main at 8c8324e26ee4cf72536c11c5a7769d19cc1dcf1b: 25 entries.
- Legacy discovery: https://catalog.skunkworksacademy.com/course-manifest.json: 5 entries. Three legacy paths beginning /course-catalog/courses/ returned 404 on 31 December 2026.
- Server publication registry: https://api.skunkworksacademy.com/api/course-publication: 27 entries, 8 published/allowlisted and 19 review/enquiry-only. Server publication status is not learner entitlement. Only three exact IDs occur in all three sources.
- Canonical /courses publication belongs to skunkworks-academy/www. A 200 for the canonical eSIM path was observed; this is a public pilot, not an approved private course release.
- The Portal source registers Azure Function course-access and uses SharePoint CourseEnrollments and Entitlements. Anonymous API subdomain request returned 401; the legacy Portal website hostname returned 404. Do not replace protected-client configuration or relax auth before the SSO/BFF and route ownership review.

Use the read-only comparator with freshly captured public JSON inputs; it writes only to stdout and does not modify the authorisation registry or infer approvals.

```sh
node scripts/reconcile-course-catalogues.mjs static/course-manifest.json legacy-manifest.json portal-publication.json
```

## Exact-ID crosswalk

A dash means absent or unspecified. Canonical candidates are source paths, not tested live redirects.

| Course ID | Source release | Legacy path | Portal publication | Candidate canonical path |
|---|---|---|---|---|
| AFF-FND-101 | unspecified | — | — | /courses/affiliate-marketing-foundations |
| AFF-OPS-301 | unspecified | — | — | /courses/affiliate-campaign-operations-and-compliance |
| AFF-TLF-201 | unspecified | — | — | /courses/affiliate-traffic-and-list-building |
| ART-101 | unspecified | — | — | /courses/professional-articulation |
| DAT-OUT-101 | unspecified | — | — | /courses/data-outlier-analysis |
| DP101 | pilot | — | — | /courses/dp101-ai-foundations |
| EDU-EDT-201 | pilot | — | — | /courses/academic-copy-editing |
| EDU-HWS-201 | pilot | — | — | /courses/hardware-software-lecturer |
| EDU-ITL-201 | pilot | — | — | /courses/it-lecturer-practice |
| EDU-MAT-201 | pilot | — | — | /courses/mathematics-for-it-lecturers |
| EDU-NET-201 | pilot | — | — | /courses/security-network-engineering-lecturer |
| EDU-PYT-201 | pilot | — | — | /courses/python-programming-lecturer |
| EDU-ROB-201 | pilot | — | — | /courses/robotics-lecturer-practice |
| EDU-SWE-201 | pilot | — | — | /courses/software-engineering-lecturer |
| EFL-DOM-101 | unspecified | — | — | /courses/easyfile-domain-setup |
| GHP-DOM-101 | unspecified | /course-catalog/courses/github-pages-setup | published | /courses/github-pages-setup |
| LXD-SLD-201 | unspecified | /courses/evidence-based-slide-design-digital-learning | — | /courses/evidence-based-slide-design-digital-learning |
| M365-LIC-101 | unspecified | /course-catalog/courses/microsoft-365-licenses | published | /courses/microsoft-365-licenses |
| MCP-AZM-101 | published | — | — | /courses/microsoft-365-azure-mcp-operations |
| PYE-101 | unspecified | — | — | /courses/python-certification-prep |
| SEC-OSINT-201 | unspecified | /courses/open-source-intelligence-gathering | — | /courses/open-source-intelligence-gathering |
| SHP-OPS-201 | unspecified | — | — | /courses/shopify/store-operations |
| SHP-UPA-101 | unspecified | /course-catalog/courses/shopify-user-permissions | published | /courses/shopify-user-permissions |
| SKA-DP-101 | pilot | — | — | /courses/storage-defender-cluster-operations |
| SKW-BEG-AI-101 | — | — | published | — |
| SKW-BEG-CLD-101 | — | — | published | — |
| SKW-BEG-CYB-101 | — | — | published | — |
| SKW-BEG-IT-101 | — | — | published | — |
| SKW-BEG-M365-101 | — | — | published | — |
| SWA-AI-001 | — | — | review | — |
| SWA-AI-002 | — | — | review | — |
| SWA-AI-003 | — | — | review | — |
| SWA-AI-004 | — | — | review | — |
| SWA-AI-005 | — | — | review | — |
| SWA-AI-006 | — | — | review | — |
| SWA-AI-007 | — | — | review | — |
| SWA-AI-008 | — | — | review | — |
| SWA-AI-009 | — | — | review | — |
| SWA-AI-010 | — | — | review | — |
| SWA-AI-011 | — | — | review | — |
| SWA-AI-012 | — | — | review | — |
| SWA-AI-013 | — | — | review | — |
| SWA-AI-014 | — | — | review | — |
| SWA-AI-015 | — | — | review | — |
| SWA-AI-016 | — | — | review | — |
| SWA-APP-009 | — | — | review | — |
| SWA-ESIM-COMP-101 | pilot | — | — | /courses/esim-compliance-essentials |
| SWA-IBM-026 | — | — | review | — |
| SWA-SEC-013 | — | — | review | — |

## Release decision

Keep legacy discovery read-only until the publisher verifies source SHA, approved course list, sitemap, redirects and the exact authenticated content route. Reconcile the three known broken aliases with the publisher; do not map review-only, unlisted or pilot courses into paid checkout. Require explicit authorisation before any redirect or publication. No sample records were used.
