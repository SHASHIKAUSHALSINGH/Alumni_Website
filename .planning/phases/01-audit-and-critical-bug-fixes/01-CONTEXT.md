# Phase 01: Audit and Critical Bug Fixes - Context

**Gathered:** 2026-12-14
**Status:** Complete
**Source:** `alumni-frontend/plan.md` (Phase 0, Phase 1, and minimum Phase 2 dependencies)

<domain>
## Phase Boundary

Deliver complete codebase audit findings and fix all 11 critical Phase 1 bugs end-to-end without altering visual design or mutating existing database records:
1. Registration premature submission on Step 2 Next button
2. Institution selection and institution-scoped department mapping
3. Dedicated `/alumni/[publicId]` profile route with backend privacy enforcement
4. URL-synchronized `/search` directory with combined search + filters and stale-response cancellation
5. Duplicate `/directory` consolidation redirecting to `/search`
6. Functional `/contact` route + `ContactEnquiry` persistence + admin enquiries view
7. Dynamic graduation batch filters (including 2025-2027) and history-derived registration years
8. Centralized backend `Department` model (including PG Diploma in Drone Technology under SBP)
9. Institution-aware `/institution/[institutionSlug]` and `/institution/[institutionSlug]/departments/[departmentSlug]` routes (404 on invalid pairs such as GP Bhilihili Mechanical)
10. Admin-managed `WebsiteSettings` social links (HTTPS-validated, hiding `#` placeholders)
11. `+91` default phone handling with Indian mobile validation and international E.164 normalization
12. Dynamic homepage statistics normalized and consistent with public directory visibility
</domain>

<decisions>
## Locked Decisions

- **Institution Slugs:** `sbp-azamgarh` (Savitri Bai Phule Government Polytechnic, Azamgarh, est. 1963) and `gp-bhilihili` (Government Polytechnic Bhilihili, Azamgarh, est. 2010).
- **PG Diploma in Drone Technology:** Seeded under `sbp-azamgarh` (`slug: drone-technology`).
- **Admin & Public Batch Truncation:** Removed `{ $limit: 10 }` truncation on batch aggregations so historical batches are accounted for accurately.
- **Migration Safety:** `src/scripts/migrate-phase1.js` defaults strictly to `--dry-run` and never auto-assigns ambiguous shared departments to a single institution.
</decisions>
