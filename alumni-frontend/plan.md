Read IMPLEMENTATION_PLAN.md completely.

Explore the entire existing frontend and backend repository before making changes.

Start with Phase 0 and Phase 1.

Identify the actual root cause of every reported existing bug using the source code.

Implement the fixes end-to-end.

Where Phase 1 requires institution models or shared database changes from Phase 2, implement the minimum necessary dependencies safely.

Preserve existing UI design, existing functionality, existing API compatibility and all existing database records.

Focus on:

1. Registration premature submission.
2. Institution selection and department mapping.
3. Broken individual alumni profile navigation.
4. URL-based search synchronization.
5. Duplicate directory consolidation.
6. Contact page 404.
7. Dynamic batch and department filters.
8. Institution-aware department routing.
9. Invalid social media links.
10. Indian phone number handling.
11. Dynamic homepage statistics.

Do not stop after producing an analysis.

Implement the actual code changes and run all relevant checks.

Use an isolated test database.

After implementation, provide:

- Root causes
- Modified files
- API changes
- Database changes
- Test results
- Remaining dependencies

Do not begin unrelated future-phase features.

Do not redesign the application.
# ROLE

Act as a Senior Full-Stack Software Engineer, Software Architect, and Technical Product Engineer.

You are working on an existing production-oriented Alumni Management Platform.

Repository:
https://github.com/SHASHIKAUSHALSINGH/Alumni_Website

The application is already developed and functional in several areas.

Your responsibility is to audit the existing implementation, identify business logic issues, fix existing bugs, improve architecture, and implement missing functional requirements.

IMPORTANT: This task focuses on business logic, backend development, database architecture, API integration, data consistency, and functional workflows.

Preserve the existing visual design. Make only the minimum frontend changes required to expose new functionality.

A separate UI redesign will be handled later.

# 1. EXISTING TECHNOLOGY STACK

Frontend:
- Next.js 16
- React 19
- TypeScript
- Tailwind CSS 4
- App Router

Backend:
- Node.js
- Express.js 5
- JavaScript
- MongoDB
- Mongoose
- JWT authentication
- Cloudinary

Verify actual package versions, folder structure, and existing implementation before making changes.

# 2. PROJECT CONTEXT

The platform serves two institutions:

1. Savitri Bai Phule Government Polytechnic, Azamgarh
2. Government Polytechnic Bhilihili, Azamgarh

Both institutions share a centralized alumni database, public website, and administration platform.

The architecture must support additional institutions in the future without requiring major code changes.

Currently observed data:

- Total applications: 402
- Approved alumni: 399
- Pending applications: 3
- Rejected applications: 0

Current department distribution:

- Civil Engineering: 201
- Electrical Engineering: 86
- Mechanical Engineering: 62
- Electronics Engineering: 49
- PG Diploma in Drone Technology: 1

Treat these numbers as an observed snapshot. Never hardcode them into application logic.

# 3. GLOBAL ENGINEERING RULES

Before implementing changes:

1. Explore the complete frontend and backend codebase.
2. Read existing project instructions and documentation.
3. Understand existing database schemas.
4. Identify all existing API endpoints.
5. Review authentication and authorization middleware.
6. Review registration and approval workflows.
7. Review current API response structures.
8. Identify duplicate components and business logic.
9. Identify hardcoded data and mock implementations.
10. Identify unused and obsolete code.

Create an implementation checklist and proceed with the work phase by phase.

Do not stop after generating an implementation plan.

Engineering constraints:

- Preserve existing working functionality.
- Preserve existing UI styling and visual design.
- Reuse existing components and utilities.
- Follow the existing repository conventions.
- Avoid unnecessary dependencies.
- Avoid unnecessary architectural rewrites.
- Maintain backward compatibility with existing records.
- Do not delete existing alumni records.
- Do not reset or replace the existing database.
- Do not silently overwrite existing alumni information.
- Do not introduce fake production data.
- Do not hardcode business metrics.
- Do not expose environment variables or credentials.
- Do not commit secrets.
- Do not change the technology stack.
- Use server-side validation for all important operations.
- Handle loading, errors, retries and concurrent submissions.
- Keep business logic separate from presentation logic.
- Complete frontend and backend integration for every feature.
- Avoid placeholder APIs and incomplete implementations.
- Use an isolated test database for automated tests.
- Do not execute destructive migrations against production.
- Preserve unrelated uncommitted changes.

# PHASE 0 — COMPLETE CODEBASE AUDIT

Perform a detailed audit of:

- Frontend pages and components
- Backend routes
- Controllers
- Database models
- Middleware
- Authentication
- Registration form
- Admin dashboard
- Bulk import
- Search
- Pagination
- Image uploads
- Analytics
- Environment configuration
- Error handling
- Form validation
- Existing API integration

Identify:

- Actual root causes of reported bugs
- Duplicate API endpoints
- Duplicate data-fetching logic
- Hardcoded dropdown options
- Hardcoded statistics
- Missing backend validations
- Missing authorization checks
- Data inconsistencies
- Broken routes
- Missing error handling
- Unnecessary API calls
- Potential performance bottlenecks

Record findings with actual file paths and relevant functions.

Proceed with implementation after the audit.

# PHASE 1 — FIX EXISTING CRITICAL BUGS

## 1.1 Registration premature submission

Current observed behavior:

The registration form contains three steps:

1. Personal Information
2. Academic Details
3. Professional Information

Clicking Next on Academic Details submits the registration and skips Professional Information.

This behavior was confirmed through the admin dashboard, where the test registration appeared as a pending record.

Investigate and fix the actual root cause.

Requirements:

- Intermediate navigation must never submit registration.
- Previous and Next buttons should use type="button".
- Only the final submission action should submit the form.
- Prevent accidental submission using the Enter key on intermediate steps.
- Ensure React state updates do not accidentally trigger submission.
- Validate the current step before proceeding.
- Preserve entered values when navigating backward and forward.
- Validate all required fields during final submission.
- Prevent duplicate submissions.
- Disable submission while a request is in progress.
- Handle failed requests without losing form data.
- Display success only after confirmed API success.
- Ensure registration API is called exactly once per successful submission.
- Implement server-side duplicate prevention and retry-safe submission handling.

Do not make professional employment information mandatory for unemployed alumni, students pursuing higher education, or alumni without employment details.

## 1.2 Missing institution selection

Add institution selection to the registration workflow.

Requirements:

- Fetch institutions from the backend.
- Require a valid institution.
- Fetch departments belonging to the selected institution.
- Reset an incompatible department when institution changes.
- Validate the institution and department relationship on the backend.
- Save institutionId and departmentId.
- Support registration initiated from a specific institution page.
- Preselect the corresponding institution when appropriate.
- Allow users to change the preselected institution.
- Support historical departments that may no longer accept new admissions.

## 1.3 Broken View Profile functionality

Current behavior:

View Profile navigates to a search URL such as:

/search?q=Shashi+Kaushal+Singh

This may display the full alumni directory instead of the selected alumni.

Implement a dedicated alumni profile route.

Recommended:

/alumni/[publicId]

Requirements:

- Use a stable, unique public identifier.
- Do not use alumni names as unique identifiers.
- Support multiple alumni with identical names.
- Ensure direct profile URLs work after refresh.
- Generate shareable profile URLs.
- Return a proper not-found response for unavailable profiles.
- Prevent public access to pending, rejected, archived, or hidden profiles.
- Apply privacy settings at the backend response level.
- Update all View Profile actions throughout the application.
- Update featured alumni links.
- Update search result links.
- Update related alumni links.

## 1.4 Search query synchronization

Fix search URL parameter handling.

Requirements:

- Read query parameters on initial page load.
- Initialize search input from URL parameters.
- Execute searches using URL values.
- Update URL when users change search or filters.
- Support browser back and forward navigation.
- Support refresh without losing filters.
- Handle URL encoding correctly.
- Debounce manual search.
- Prevent stale API responses from overwriting newer results.
- Reset pagination when filters change.
- Support clearing individual filters.
- Support clearing all filters.

Example:

/search?q=Shashi%20Kaushal%20Singh

must return matching records.

## 1.5 Consolidate duplicate directories

Current routes:

/directory
/search

Observed behavior:

- /directory displays 50 records.
- /search reports 399 approved alumni.

Use /search as the canonical alumni directory.

Requirements:

- Consolidate business logic.
- Use a single reusable directory implementation.
- Use one consistent search API.
- Redirect /directory to /search.
- Preserve compatible query parameters.
- Update header navigation.
- Update footer navigation.
- Update all internal links.
- Remove obsolete duplicate implementations after verifying references.
- Ensure consistent record counts.

## 1.6 Fix Contact Us route

Current route:

/contact

returns 404.

Implement a functional contact route using existing design components.

Include:

- Institution selection
- Institution address
- Official email
- Phone number
- Office hours
- Google Maps location
- Official website
- Contact form
- Enquiry category

Contact form submissions should be stored in the database and accessible through the admin portal.

Implement validation, rate limiting and submission confirmation.

Do not fabricate official contact information.

## 1.7 Fix hardcoded batch filters

Current batch filters end at 2024 despite records from 2025, 2026 and 2027.

Requirements:

- Generate public directory batch filters from available published records.
- Sort years in descending order.
- Generate registration-year options from institution history and valid academic rules.
- Support older graduation years.
- Avoid hardcoding the latest year.
- Distinguish graduated alumni from current students.
- Support expected graduation year separately when student registration is enabled.
- Preserve existing future-year records for review.
- Do not automatically publish future graduates as graduated alumni.

## 1.8 Fix incorrect department filters

Current departments contain unrelated values such as:

- Physics
- Chemistry
- Mathematics
- Biotechnology

Some actual departments are missing from the filters.

Requirements:

- Maintain departments in a centralized backend collection.
- Associate each department with an institution.
- Use the same source for registration, directory, admin management and bulk import.
- Support department aliases during migration.
- Retain valid historical departments.
- Avoid deleting existing records with inconsistent department names.
- Allow admin review of unmapped departments.

## 1.9 Fix institution-specific department URLs

Current department routes:

/institution/departments/civil

do not identify the selected institution.

Implement institution-aware routes:

/institution/[institutionSlug]

/institution/[institutionSlug]/departments/[departmentSlug]

Requirements:

- Resolve institution identity from the URL.
- Resolve department within the selected institution.
- Ensure direct links work on refresh.
- Ensure invalid institution-department combinations return 404.
- Preserve active institution across navigation.
- Preserve legacy URLs using appropriate redirects or institution selection when ambiguous.
- Ensure alumni links carry the correct institution and department filters.
- Ensure faculty and department data belong to the selected institution.

## 1.10 Fix invalid social media links

Current social media links use "#".

Requirements:

- Store social links in website settings.
- Allow admin to manage links.
- Validate external URLs.
- Hide unavailable links.
- Remove placeholder links.
- Use safe external-link behavior.

## 1.11 Fix phone number handling

Requirements:

- Default country code to +91.
- Replace US phone placeholder.
- Support Indian mobile number validation.
- Normalize international phone numbers consistently.
- Preserve international alumni support.
- Avoid losing leading country codes.
- Store normalized phone numbers as strings.
- Keep optional phone fields optional unless business rules require them.

## 1.12 Fix incorrect homepage statistics

Remove hardcoded statistics.

Fetch actual statistics from the backend:

- Published alumni count
- Active institutions
- Represented departments
- Unique cities
- Unique employers
- Available mentors

Normalize city and employer values before aggregation.

Use the same public visibility rules as the directory.

Avoid inflated or unsupported marketing claims.

# PHASE 2 — DATABASE AND MULTI-INSTITUTION ARCHITECTURE

Review existing MongoDB schemas before modifying them.

Extend existing schemas wherever practical.

## 2.1 Institution model

Support:

- name
- shortName
- slug
- institutionCode
- logo
- establishedYear
- description
- history
- principalDetails
- affiliation
- approvalDetails
- address
- district
- state
- postalCode
- contactEmail
- contactPhone
- website
- googleMapsUrl
- socialLinks
- campusImages
- facilities
- milestones
- isActive
- createdAt
- updatedAt

Use unique institution slugs.

## 2.2 Department model

Support:

- institutionId
- name
- shortName
- slug
- departmentCode
- description
- courseType
- courseDuration
- establishedYear
- intake
- headOfDepartment
- laboratories
- historicalAliases
- isActive
- isAvailableForRegistration
- createdAt
- updatedAt

Use a compound unique index for institutionId and department slug.

## 2.3 Alumni model

Extend the existing alumni schema to support:

IDENTITY

- publicId
- userId
- firstName
- lastName
- fullName
- email
- normalizedEmail
- phone
- profilePhoto

ACADEMIC INFORMATION

- institutionId
- departmentId
- enrollmentNumber
- admissionYear
- graduationYear
- academicStatus
- expectedGraduationYear

PROFESSIONAL INFORMATION

- employmentStatus
- currentDesignation
- currentCompany
- employmentSector
- industry
- currentCity
- state
- country
- professionalExperience[]

Employment types should support:

- Government
- PSU
- Private
- Business
- Self Employed
- Higher Education
- Job Seeking
- Retired
- Other

HIGHER EDUCATION

- degree
- university
- specialization
- startYear
- completionYear

Allow multiple higher education entries.

SOCIAL INFORMATION

- linkedInUrl
- githubUrl
- portfolioUrl
- biography
- skills

CONTRIBUTION

- availableForMentorship
- availableForReferrals
- mentorshipTopics
- availableForGuestLecture

PROFILE MANAGEMENT

- registrationSource
- approvalStatus
- visibilityStatus
- accountClaimStatus
- isFeatured
- featuredOrder
- emailVerifiedAt
- phoneVerifiedAt
- approvedBy
- approvedAt
- rejectionReason
- correctionReason
- createdAt
- updatedAt

PRIVACY SETTINGS

- showEmail
- showPhone
- showCurrentCompany
- showLocation
- showSocialLinks
- allowContactRequests

Default sensitive contact information to private.

Keep application approval, account verification, account ownership and public visibility as separate concepts.

## 2.4 Supporting models

Implement where required:

- User
- AdminUser
- ProfileClaimRequest
- ProfileUpdateRequest
- Notification
- ContactEnquiry
- ImportHistory
- ActivityLog
- WebsiteSettings
- Achievement
- SuccessStory
- Event
- EventRegistration
- JobOpportunity
- MentorshipRequest
- Announcement
- Gallery

Avoid creating redundant collections if equivalent functionality already exists.

## 2.5 Database migration

Existing alumni data must be preserved.

Create idempotent migration scripts with:

- Dry-run mode
- Record count summary
- Existing field mapping
- Department normalization
- Institution mapping
- Missing institution report
- Potential duplicate report
- Invalid academic year report
- Missing contact information report
- Generated public identifiers
- Migration error reporting
- Rollback or recovery instructions

Do not automatically assign every alumni to one institution.

Records whose institution cannot be determined must remain unassigned and appear in an admin review queue.

Preserve previously approved records and their visibility during migration unless a record is explicitly restricted.

Support legacy fields during the migration period.

Verify record counts before and after migration.

Do not create unique indexes until existing data conflicts have been evaluated.

# PHASE 3 — ADVANCED ALUMNI DIRECTORY

Implement a single backend-driven alumni search API.

Support filters:

- Free-text search
- Institution
- Department
- Graduation year
- Current company
- Current city
- Employment sector
- Government
- PSU
- Private
- Business
- Available for mentorship
- Available for referrals

Support:

- Pagination
- Sorting
- Multiple compatible filters
- Total filtered count
- Dynamic filter options
- Case-insensitive search
- Whitespace normalization
- Reset filters
- URL synchronization

Example API:

GET /api/alumni

Query parameters:

q
institutionId
departmentId
graduationYear
company
city
employmentSector
availableForMentorship
availableForReferrals
page
limit
sortBy
sortOrder

Reuse existing endpoint conventions where possible.

Example response:

{
  "success": true,
  "data": [],
  "pagination": {
    "page": 1,
    "limit": 12,
    "total": 399,
    "totalPages": 34,
    "hasNextPage": true,
    "hasPreviousPage": false
  },
  "filters": {
    "institutions": [],
    "departments": [],
    "graduationYears": [],
    "companies": [],
    "cities": [],
    "employmentSectors": []
  }
}

Ensure:

- Only publicly eligible alumni are returned.
- Private attributes cannot be inferred through filters or search.
- All filters operate on the complete dataset.
- Filtering happens before pagination.
- Counts are calculated after filtering.
- Results use stable sorting.
- Page size is bounded.
- Query inputs are validated.
- Database queries use appropriate indexes.
- Untrusted query input cannot become MongoDB operators.
- Department options respect the selected institution.
- Clearing filters restores the complete eligible directory.

# PHASE 4 — INDIVIDUAL ALUMNI PROFILES

Implement:

/alumni/[publicId]

Each profile should support:

## Personal

- Profile photo
- Full name
- Current city
- Biography

## Academic

- Institution
- Department
- Graduation year

## Professional

- Current company
- Designation
- Employment sector
- Professional experience

## Higher Education

- Degree
- University
- Specialization
- Completion year

## Social

- LinkedIn
- GitHub
- Portfolio

## Contribution

- Available for mentorship
- Available for referrals
- Available for guest lectures

## Contact

- Privacy-controlled contact information
- Contact request functionality

## Related Alumni

- Same institution
- Same department
- Same graduation batch

Exclude the current alumni from recommendations.

Generate appropriate metadata for public profile pages.

Avoid exposing:

- Private phone numbers
- Private email addresses
- Authentication details
- Enrollment numbers
- Internal admin notes
- Internal verification documents

# PHASE 5 — AUTHENTICATION AND PROFILE OWNERSHIP

Implement alumni authentication while preserving existing admin authentication.

## 5.1 Authentication

Support:

- Email OTP login
- Email verification
- Session management
- Logout
- Session expiration
- Secure account recovery

Use existing JWT infrastructure where appropriate.

Implement:

- Expiring OTPs
- Hashed OTP storage
- Resend cooldown
- Attempt limits
- Rate limiting
- One-time consumption
- Secure session handling
- Generic responses that avoid exposing account existence

Never expose OTPs through production API responses or logs.

Use configurable email delivery providers.

## 5.2 Existing profile claiming

The platform contains hundreds of imported profiles.

Prevent alumni from creating duplicate profiles when an existing record is available.

Flow:

1. User enters email or enrollment information.
2. Backend identifies potential existing records.
3. Verify ownership using registered contact information.
4. If verification succeeds, link the account to the existing alumni record.
5. If verification is unavailable, create a manual admin claim request.
6. Admin reviews the claim.
7. Approved claim links the user to the existing record.

Requirements:

- Do not grant ownership using name and graduation year alone.
- Do not overwrite existing verified contact details automatically.
- Prevent multiple users from claiming the same profile.
- Handle concurrent claim attempts safely.
- Preserve audit history.
- Keep existing approved profiles visible during claim review.

## 5.3 Alumni personal dashboard

Implement authenticated routes:

/account
/account/profile
/account/edit-profile
/account/requests
/account/privacy
/account/settings

Allow alumni to:

- View their profile.
- Update professional details.
- Update profile photograph.
- Add higher education.
- Update LinkedIn and social links.
- Update mentorship preferences.
- Manage privacy preferences.
- Check approval status.
- Track correction requests.
- Request account deletion.

Sensitive identity and academic changes should require appropriate verification or admin approval.

Store proposed profile changes separately until approval when review is required.

Keep the previously approved profile publicly visible during update review.

# PHASE 6 — ADMIN APPROVAL WORKFLOW

Implement a consistent application lifecycle.

Application statuses:

- PENDING
- UNDER_REVIEW
- CORRECTION_REQUIRED
- APPROVED
- REJECTED

Visibility statuses:

- PUBLISHED
- HIDDEN
- ARCHIVED

Claim statuses:

- UNCLAIMED
- CLAIM_PENDING
- CLAIMED

Registration sources:

- SELF_REGISTERED
- BULK_IMPORT
- ADMIN_CREATED

Implement valid transition rules.

New registration:

PENDING -> UNDER_REVIEW

Reviewer decisions:

UNDER_REVIEW -> APPROVED
UNDER_REVIEW -> CORRECTION_REQUIRED
UNDER_REVIEW -> REJECTED

Correction workflow:

CORRECTION_REQUIRED -> PENDING

Allow direct review decisions from PENDING where compatible with the existing workflow.

Requirements:

- Only authorized administrators can make review decisions.
- Record the reviewing administrator.
- Record review timestamps.
- Require rejection reasons.
- Require correction reasons.
- Maintain review history.
- Prevent invalid status transitions.
- Prevent two administrators from applying conflicting decisions.
- Notify alumni about decisions.
- Ensure notification failure does not corrupt application state.
- Allow safe retries.
- Support resubmission after correction.
- Avoid duplicate applications.

Replace unsupported promises such as guaranteed approval within 24 hours with configurable or accurate confirmation text.

# PHASE 7 — ADMIN PORTAL BUSINESS LOGIC

Existing admin base route:

/admin-portal-2025

Preserve existing working routes and authentication.

Implement the following functional modules.

## 7.1 Dashboard

Fetch real statistics:

- Total applications
- Approved alumni
- Pending approvals
- Rejected applications
- Correction requests
- Pending profile claims
- Pending profile updates
- Incomplete profiles
- Potential duplicates
- Unassigned institutions
- Monthly registrations
- Published alumni

All statistics should support institution filtering.

## 7.2 Alumni management

Implement backend-driven:

- Search
- Institution filter
- Department filter
- Graduation year filter
- Approval status filter
- Registration source filter
- Claim status filter
- Employment status filter
- Registration date range
- Pagination
- Sorting
- Profile completeness filter

Support actions:

- Add alumni
- View details
- Edit details
- Approve
- Reject
- Request correction
- Hide from directory
- Restore visibility
- Archive
- Restore archived record
- Feature on homepage
- View activity history

Implement soft deletion or archival for normal administrative removal.

## 7.3 Bulk administrative actions

Support:

- Bulk institution assignment
- Bulk department assignment
- Bulk approval
- Bulk archive
- Export selected records

Validate every selected record individually.

Return affected, skipped and failed record counts.

Restrict bulk operations according to admin permissions.

## 7.4 Profile claim requests

Admin should be able to:

- Review incoming claims
- Compare submitted information against existing records
- Request additional verification
- Approve claim
- Reject claim with reason
- Review previous claim history

## 7.5 Profile update requests

Admin should be able to:

- Compare old values and proposed values.
- Approve updates.
- Reject updates with reason.
- Request corrections.
- Review update history.

Prevent approval of stale requests that would overwrite more recent changes.

## 7.6 Institution management

Allow authorized admins to:

- Create an institution
- Update institution details
- Manage principal information
- Manage department details
- Manage faculty
- Manage facilities
- Manage campus gallery
- Manage milestones
- Manage contact information
- Activate or deactivate institutions

Changes should be reflected on the public website.

## 7.7 Featured alumni management

Allow admins to:

- Select approved alumni
- Add or remove featured alumni
- Change display order
- Set active visibility
- Preview selected alumni

Store references to existing alumni records.

Do not duplicate profile data.

Automatically exclude hidden or archived alumni from featured sections.

# PHASE 8 — BULK IMPORT AND EXPORT

Improve the existing Excel and CSV import feature.

Supported fields:

- Full Name
- Institution Code
- Department
- Graduation Year
- Enrollment Number
- Email
- Mobile
- Employment Status
- Company
- Designation
- City
- LinkedIn
- Photo URL

Implement a staged import process.

Step 1: Upload
Step 2: Parse
Step 3: Map columns
Step 4: Validate
Step 5: Detect duplicates
Step 6: Preview
Step 7: Confirm
Step 8: Import
Step 9: Generate report

Requirements:

- Support existing spreadsheet layouts.
- Support institution selection for legacy files.
- Validate institution and department mapping.
- Detect duplicates within the uploaded file.
- Detect existing database records.
- Do not silently overwrite matching records.
- Preserve valid existing data.
- Support importing valid rows only.
- Return row-level validation errors.
- Support retry-safe imports.
- Track partial failures.
- Store import history.
- Generate downloadable error reports.
- Track who performed the import.
- Prevent repeated uploads from creating duplicates.
- Validate file types and sizes.
- Safely handle external photo sources.
- Clean up temporary files.

Export requirements:

- Export filtered alumni.
- Export selected records.
- Support CSV and Excel.
- Enforce institution and field permissions.
- Protect exported spreadsheets from formula injection.
- Record export events in activity logs.

# PHASE 9 — ANALYTICS AND REPORTING

Fix current analytics inconsistencies.

Observed:

Approved alumni: 399

Displayed batch counts:

2027: 5
2026: 57
2025: 45
2024: 55
2023: 59
2022: 60
2021: 19
2020: 18
2019: 6
2018: 9

Displayed total: 333

Investigate the missing 66-record difference.

Check:

- Aggregation pipeline limits
- Hardcoded latest ten batches
- Missing years
- Incorrect field mapping
- Status filtering
- Invalid academic years
- Legacy records

Do not modify historical records just to make chart totals match.

Implement accurate statistics:

- Institution-wise distribution
- Department-wise distribution
- Graduation year distribution
- Monthly registrations
- Employment distribution
- Top employers
- City-wise distribution
- Mentorship availability
- Referral availability
- Claimed profiles
- Unclaimed profiles
- Incomplete profiles
- Approval rate
- Average review time

Requirements:

- Clearly define the population used for every metric.
- Support institution filters.
- Support department filters.
- Support batch filters.
- Support date ranges.
- Handle missing values explicitly.
- Show full totals or label limited datasets accurately.
- Use MongoDB aggregation pipelines where appropriate.
- Avoid loading the entire database into frontend memory.
- Keep dashboard and analytics metric definitions consistent.

# PHASE 10 — ALUMNI ACHIEVEMENTS AND SUCCESS STORIES

Implement a functional achievements and success stories module.

Categories:

- Government job selection
- UPSC
- UPPSC
- SSC JE
- PSU selection
- Higher education
- Entrepreneurship
- Career progression
- Awards
- Research
- Other achievements

Support:

- Linked alumni profile
- Institution
- Title
- Description
- Achievement date
- Category
- Cover image
- Optional supporting document
- Publication status
- Featured status

Workflow:

1. Alumni submits achievement.
2. Admin reviews submission.
3. Admin approves or requests correction.
4. Approved achievement appears on the public website.

Routes:

/success-stories
/success-stories/[slug]

Support institution-specific and department-specific achievements.

Keep verification documents private.

# PHASE 11 — JOBS AND INTERNSHIPS

Implement an alumni-driven career opportunities module.

Opportunity types:

- Full-time job
- Internship
- Apprenticeship
- Referral
- Walk-in interview
- Government opportunity
- PSU opportunity

Fields:

- Title
- Company
- Opportunity type
- Description
- Eligible departments
- Eligible graduation years
- Required experience
- Location
- Work mode
- Salary range
- Application deadline
- Application URL
- Posted by
- Institution scope
- Approval status

Workflow:

1. Verified alumni submits an opportunity.
2. Admin reviews opportunity.
3. Approved opportunity becomes publicly visible.
4. Expired opportunities automatically leave active listings.
5. Alumni can save opportunities.
6. Authorized owners can update or close postings.

Routes:

/opportunities
/opportunities/[slug]
/account/opportunities

Implement:

- Search
- Filters
- Pagination
- Save and unsave
- Deadline handling
- Expiration rules
- External URL validation
- Moderation
- Reporting inappropriate listings

Use consistent timezone handling for deadlines.

# PHASE 12 — EVENTS AND ANNOUNCEMENTS

Implement events and announcement management.

Event categories:

- Alumni meet
- Batch reunion
- Guest lecture
- Technical workshop
- Placement drive
- Webinar
- College celebration

Event fields:

- Title
- Description
- Institution
- Event type
- Start date
- End date
- Venue
- Online meeting information
- Registration deadline
- Capacity
- Cover image
- Registration status
- Publication status

Implement:

- Event creation
- Event editing
- Upcoming events
- Past events
- Event registration
- Registration cancellation
- Participant list
- Capacity management
- Duplicate registration prevention
- Event cancellation
- Event reminders
- Attendance management
- Past event gallery

Ensure concurrent registrations cannot exceed event capacity.

Routes:

/events
/events/[slug]
/account/events

Announcements should support:

- Title
- Description
- Institution scope
- Publish date
- Expiry date
- Priority
- Attachments
- Published or draft state

# PHASE 13 — MENTORSHIP AND REFERRALS

Implement an opt-in mentorship module.

Alumni can indicate willingness to help with:

- Career guidance
- Government exam preparation
- Higher education
- Interview preparation
- Resume review
- Technical skills
- Entrepreneurship
- Job referrals

Mentor fields:

- Available topics
- Availability
- Preferred contact method
- Maximum active requests
- Mentorship preferences

Mentorship workflow:

1. Alumni opts into mentorship.
2. Eligible users search for mentors.
3. User submits a mentorship request.
4. Mentor receives notification.
5. Mentor accepts or declines.
6. Accepted requests enable appropriate communication.
7. Request can be completed or cancelled.

Request statuses:

- PENDING
- ACCEPTED
- DECLINED
- COMPLETED
- CANCELLED
- EXPIRED

Requirements:

- Prevent self-requests.
- Prevent duplicate active requests.
- Respect mentor capacity.
- Respect privacy settings.
- Do not publicly expose private contact information.
- Allow mentors to pause availability.
- Support reporting and blocking abusive requests.

Routes:

/mentorship
/account/mentorship
/account/referrals

# PHASE 14 — HOMEPAGE AND CONTENT MANAGEMENT

Connect existing homepage sections to backend APIs.

Implement dynamic content for:

1. Hero information
2. Alumni statistics
3. Institutions
4. Featured alumni
5. Success stories
6. Upcoming events
7. Latest opportunities
8. Mentorship availability
9. Campus gallery
10. Announcements
11. Contact information
12. Social media links

Use centralized website settings where appropriate.

Requirements:

- Admin-managed content.
- Institution-specific content.
- Draft and published states.
- Scheduled publication where required.
- Configurable ordering.
- Fallback handling for missing content.
- Automatically hide unavailable sections when appropriate.
- Refresh cached content after administrative changes.

Avoid displaying incomplete, fake, or unavailable information.

# PHASE 15 — ROUTING AND NAVIGATION

Implement consistent functional routes.

PUBLIC ROUTES

/
/search
/alumni/[publicId]
/institution
/institution/[institutionSlug]
/institution/[institutionSlug]/departments/[departmentSlug]
/register
/login
/opportunities
/opportunities/[slug]
/events
/events/[slug]
/success-stories
/success-stories/[slug]
/mentorship
/contact
/privacy-policy
/terms

ALUMNI ACCOUNT ROUTES

/account
/account/profile
/account/edit-profile
/account/requests
/account/privacy
/account/settings
/account/events
/account/opportunities
/account/mentorship

ADMIN ROUTES

/admin-portal-2025/dashboard
/admin-portal-2025/alumni
/admin-portal-2025/approvals
/admin-portal-2025/profile-claims
/admin-portal-2025/profile-updates
/admin-portal-2025/bulk-import
/admin-portal-2025/institutions
/admin-portal-2025/departments
/admin-portal-2025/faculty
/admin-portal-2025/featured-alumni
/admin-portal-2025/success-stories
/admin-portal-2025/events
/admin-portal-2025/announcements
/admin-portal-2025/gallery
/admin-portal-2025/opportunities
/admin-portal-2025/mentorship
/admin-portal-2025/enquiries
/admin-portal-2025/analytics
/admin-portal-2025/admin-users
/admin-portal-2025/activity-logs
/admin-portal-2025/settings

Reuse existing equivalent routes when available.

Ensure:

- No broken navigation.
- No placeholder links.
- Correct active navigation.
- Correct authentication guards.
- Direct URLs work.
- Browser refresh works.
- Browser back and forward behavior works.
- Legacy routes redirect appropriately.
- Institution context is preserved.

# PHASE 16 — ROLE-BASED ACCESS CONTROL

Implement backend-enforced authorization.

Roles:

1. SUPER_ADMIN
2. INSTITUTION_ADMIN
3. CONTENT_EDITOR
4. ALUMNI

SUPER_ADMIN:

- Manage all institutions.
- Manage all alumni.
- Manage administrators.
- Manage global settings.
- Review global reports.

INSTITUTION_ADMIN:

- Manage assigned institutions.
- Review assigned alumni.
- Manage assigned departments.
- Manage assigned institution content.
- Access permitted reports.

CONTENT_EDITOR:

- Manage permitted content.
- Manage events.
- Manage gallery.
- Manage announcements.
- Manage success stories.

ALUMNI:

- Manage own account.
- Manage own profile.
- Submit achievements.
- Submit opportunities.
- Register for events.
- Participate in mentorship.

Requirements:

- Enforce permissions on backend endpoints.
- Validate resource ownership.
- Prevent cross-institution administrative access.
- Restrict personal data exports.
- Restrict sensitive fields.
- Prevent unauthorized status changes.
- Keep administrative actions auditable.
- Do not rely on hidden URLs for authorization.

# PHASE 17 — NOTIFICATIONS

Implement a centralized notification system.

Notification events:

- Registration received
- Registration approved
- Registration rejected
- Correction requested
- Profile update approved
- Profile update rejected
- Account claim approved
- Account claim rejected
- New mentorship request
- Mentorship accepted
- Event registration confirmation
- Event reminder
- Event cancellation
- Relevant opportunity notification

Support:

- In-app notifications
- Configurable email notifications
- Read and unread status
- Mark all as read
- Pagination
- Notification preferences
- Relevant destination links
- Retry-safe delivery

Avoid duplicate notification delivery.

Use environment configuration for external email services.

# PHASE 18 — CODE QUALITY AND ARCHITECTURE

Review existing architecture and improve incrementally.

Frontend:

- Centralize API calls.
- Reuse existing HTTP clients.
- Create shared TypeScript types.
- Centralize route definitions.
- Centralize constants.
- Reuse validation schemas.
- Separate API logic from components.
- Remove duplicate data-fetching logic.
- Handle API cancellation.
- Handle loading and empty states.
- Handle errors consistently.
- Avoid unnecessary re-renders.
- Avoid unnecessary client-side fetching.
- Use appropriate Next.js server and client components.

Backend:

Maintain a clear separation of responsibilities:

Routes -> Middleware -> Controllers -> Services -> Models

Implement:

- Centralized error handling.
- Consistent API responses.
- Centralized validation.
- Shared pagination helpers.
- Shared authorization helpers.
- Shared public alumni visibility rules.
- Shared institution validation.
- Shared search and filtering logic.
- Shared notification services.
- Appropriate database indexes.

Avoid unnecessary abstractions and overengineering.

Follow existing code conventions before introducing new patterns.

# PHASE 19 — SECURITY AND DATA PRIVACY

Implement appropriate protections for personal alumni information.

Requirements:

- Validate request bodies.
- Validate route parameters.
- Validate query parameters.
- Restrict editable fields.
- Prevent mass assignment.
- Enforce authentication and authorization.
- Apply appropriate rate limits.
- Protect sensitive personal information.
- Validate image uploads.
- Restrict file sizes and allowed file types.
- Use secure authentication configuration.
- Configure appropriate CORS policies.
- Avoid exposing internal errors.
- Avoid logging passwords, OTPs and tokens.
- Restrict administrative exports.
- Keep review documents private.
- Ensure profile privacy preferences are enforced by backend responses.
- Record important administrative changes.

Add audit logging for:

- Profile approval
- Profile rejection
- Profile editing
- Profile archival
- Profile claiming
- Bulk imports
- Data exports
- Administrator changes
- Institution changes
- Permission changes

# PHASE 20 — TESTING AND ACCEPTANCE CRITERIA

Run existing lint, typecheck, test and build commands.

Add regression tests for critical business logic.

REGISTRATION TESTS

- Next on step one does not submit.
- Next on step two does not submit.
- Final submit creates exactly one application.
- Previous preserves form state.
- Duplicate clicks do not create duplicate records.
- Invalid institution and department combinations fail.
- Invalid academic years fail.
- Failed submission preserves user input.

DIRECTORY TESTS

- Query parameter search works.
- Manual search works.
- Institution filter works.
- Department filter works.
- Batch filter works.
- Combined filters work.
- Pagination works.
- Filtering resets pagination.
- Hidden profiles are excluded.
- Pending profiles are excluded.
- Directory redirect preserves query parameters.

PROFILE TESTS

- Public profile URLs work.
- Duplicate names resolve correctly.
- Private fields remain private.
- Archived profiles are unavailable.
- Related alumni exclude the current profile.

ADMIN TESTS

- Approve application.
- Reject application with reason.
- Request correction.
- Resubmit corrected application.
- Prevent conflicting review decisions.
- Restrict institution administrators to assigned data.
- Preserve activity history.

IMPORT TESTS

- Valid spreadsheet.
- Missing required fields.
- Duplicate spreadsheet rows.
- Existing database duplicates.
- Invalid institution mapping.
- Invalid department mapping.
- Partial import failure.
- Retry without duplicate insertion.

DATA CONSISTENCY TESTS

- Public homepage count matches public directory count.
- Admin totals match corresponding application statuses.
- Analytics correctly account for historical batches.
- Institution counts match institution-filtered records.
- Missing and legacy values are handled consistently.
- Migration preserves existing record counts.
- Migration can run repeatedly without duplicate changes.

AUTHENTICATION TESTS

- OTP expiration.
- OTP reuse prevention.
- Unauthorized profile modification fails.
- Duplicate profile claims fail.
- Concurrent ownership claims are handled safely.

EVENT AND MENTORSHIP TESTS

- Duplicate event registration prevention.
- Event capacity enforcement.
- Expired opportunity exclusion.
- Duplicate mentorship request prevention.
- Mentor availability enforcement.

Use isolated test data.

Never create test registrations in the live database.

# PHASE 21 — FINAL VERIFICATION AND DELIVERY

After completing implementation:

1. Run frontend lint.
2. Run frontend type checking.
3. Run production frontend build.
4. Run backend tests.
5. Run integration tests.
6. Verify critical user journeys.
7. Verify existing record compatibility.
8. Verify migrations using dry-run mode.
9. Verify all public routes.
10. Verify all protected routes.
11. Verify role-based access.
12. Review modified files.
13. Check for accidental secrets or unrelated changes.

Provide a final implementation report containing:

- Root cause of each existing issue.
- Issues fixed.
- Features implemented.
- Files changed.
- Database schema changes.
- Migration scripts.
- API endpoints added or modified.
- Environment variables required.
- Commands to run.
- Tests executed.
- Test results.
- Remaining limitations.
- External dependencies requiring configuration.

Do not claim that a feature is complete unless the frontend, backend, database integration and relevant error handling are implemented.

Do not fabricate successful test results.

# EXECUTION INSTRUCTIONS

Work in dependency order.

Start with the codebase audit and critical bug fixes.

Then implement database architecture, institution management, directory functionality, registration, profile ownership, admin workflows and remaining modules.

Maintain a checklist throughout implementation.

Do not stop after analysis or planning.

Do not redesign existing UI.

Do not perform unrelated refactoring.

Do not deploy, push commits to remote repositories, or execute irreversible production database changes without explicit authorization.

Where external credentials are unavailable, complete the code integration using environment configuration and clearly document what remains unverified.

Implement production-quality, maintainable code compatible with the existing application.