# Roadmap: Alumni Management Platform

Source specification: `alumni-frontend/plan.md`

## Phases

- [x] **Phase 1: Audit and Critical Bug Fixes** — Complete Phase 0 codebase audit, fix all 11 critical Phase 1 bugs end-to-end, and introduce minimum Phase 2 multi-institution models + non-destructive dry-run migration.
- [x] **Phase 2: Database and Multi-Institution Architecture** — Complete extended Institution, Department, Alumni, and supporting schemas + full migration workflows.
- [x] **Phase 3: Advanced Alumni Directory** — Expand directory filters (employment sector, company, city, mentorship, referrals) and sorting options.
- [x] **Phase 4: Individual Alumni Profiles** — Expand `/alumni/[publicId]` with higher education, experience timeline, contribution flags, and contact requests.
- [ ] **Phase 5: Authentication and Profile Ownership** *(Skipped/deferred per explicit user request — no email OTP login or `/account/*` routes for now)*
- [x] **Phase 6: Admin Approval Workflow** — Full state-machine transitions (`PENDING`, `UNDER_REVIEW`, `CORRECTION_REQUIRED`, `APPROVED`, `REJECTED`) with audit history and correction resubmission.
- [x] **Phase 7: Admin Portal Business Logic** — Complete institution-filtered dashboard, alumni management actions, bulk admin operations, approval review queue, institution CMS, and featured alumni management.
- [x] **Phase 8: Bulk Import and Export** — Staged Excel/CSV import preview & commit with column mapping, duplicate preview, error CSV reports, and formula-injection-safe exports.
- [x] **Phase 9: Analytics and Reporting** — Institution/department/batch/employment/city/mentorship/review-time analytics via MongoDB aggregation pipelines (no 10-batch truncation).
- [x] **Phase 10: Alumni Achievements and Success Stories** — Submission, moderation, and `/success-stories` + `/success-stories/[slug]` public showcase.
- [x] **Phase 11: Jobs and Internships** — Verified alumni career opportunity board (`/opportunities` + `/opportunities/[slug]`) with moderation, abuse reporting, and deadline expiration.
- [x] **Phase 12: Events and Announcements** — Capacity-safe event registration (`/events` + `/events/[slug]`) and institution-scoped announcements & gallery.
- [x] **Phase 13: Mentorship and Referrals** — Opt-in mentorship directory and capacity-bounded mentorship requests (`/mentorship`) + admin monitoring.
- [x] **Phase 14: Homepage and Content Management** — Admin-managed dynamic homepage sections, hero copy overrides, section visibility toggles, and settings CMS.
- [x] **Phase 15: Routing and Navigation** — Complete public and `/admin-portal-2025/*` route tree and RBAC nav guards.
- [x] **Phase 16: Role-Based Access Control** — Backend RBAC (`SUPER_ADMIN`, `INSTITUTION_ADMIN`, `CONTENT_EDITOR`) and role-scoped frontend admin navigation.
- [x] **Phase 17: Notifications** — In-app and configurable webhook email notifications with dedupe keys.
- [x] **Phase 18: Code Quality and Architecture** — Modular frontend/backend service layering, TypeScript interfaces, and ESLint/React 19 compliance.
- [x] **Phase 19: Security and Data Privacy** — Field allowlists, mass-assignment prevention, formula-injection CSV sanitization, upload validation, soft-archive, and administrative audit logging.
- [x] **Phase 20: Testing and Acceptance Criteria** — Full regression suite across registration, directory, profiles, admin workflows, RBAC, bulk import/export, analytics, stories, opportunities, events, and mentorship.
- [x] **Phase 21: Final Verification and Delivery** — End-to-end Next.js 16 production build, TypeScript/ESLint clean checks, and verified test suites.

---

## Phase Details

### Phase 1: Audit and Critical Bug Fixes
**Goal:** Identify root causes of all reported existing bugs from source code (Phase 0) and implement end-to-end fixes for all Phase 1 items with minimum safe Phase 2 Institution/Department dependencies and isolated test suites.
**Depends on:** None
**Plans:** 1 completed

### Phase 2: Database and Multi-Institution Architecture
**Goal:** Extend `Institution`, `Department`, and `Alumni` schemas to full Phase 2 specifications (higher education, experience arrays, employment sectors, claim statuses) with idempotent migrations.
**Depends on:** Phase 1
