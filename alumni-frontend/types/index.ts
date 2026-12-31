export interface VerificationMeta {
  sourceUrls?: string[];
  verifiedAt?: string;
  verificationStatus?: 'VERIFIED' | 'PARTIAL' | 'UNCONFIRMED';
  notes?: string[];
}

export interface PublishedSeatIntake {
  total?: number | null;
  regular?: number | null;
  lateral?: number | null;
}

export interface DepartmentFacultyMember {
  _id?: string;
  name: string;
  designation?: string;
  isHod?: boolean;
  qualification?: string;
  specialization?: string;
}

export interface InstitutionMetrics {
  publishedAlumniCount: number;
  unassignedLegacyAlumniCount: number;
}

export interface DepartmentMetrics {
  publishedAlumniCount: number;
  unassignedDepartmentAlumniCount: number;
}

export interface PrincipalDetails {
  name?: string;
  title?: string;
  qualification?: string;
  specialization?: string;
  email?: string;
  phone?: string;
  joining?: string;
  experience?: string;
  bio?: string;
  photo?: string;
}

export interface InstitutionFacility {
  _id?: string;
  name: string;
  category?: string;
  description?: string;
  capacity?: string;
}

export interface InstitutionMilestone {
  _id?: string;
  year: string;
  title: string;
  description?: string;
}

export interface InstitutionCampusImage {
  _id?: string;
  url: string;
  title?: string;
  category?: string;
}

export interface InstitutionFacultyMember {
  _id?: string;
  name: string;
  designation?: string;
  departmentSlug?: string;
  isHod?: boolean;
  qualification?: string;
  experience?: string;
  subjects?: string;
  email?: string;
  photo?: string;
}

export interface Institution {
  _id: string;
  name: string;
  shortName: string;
  slug: string;
  legacyKey?: string;
  institutionCode?: string;
  institutionType?: string;
  heroTagline?: string;
  logo?: string;
  establishedYear: number;
  description?: string;
  history?: string;
  principalDetails?: PrincipalDetails;
  affiliation?: string;
  approvalDetails?: string;
  address?: string;
  locationLabel?: string;
  addressNote?: string;
  district?: string;
  state?: string;
  postalCode?: string;
  contactEmail?: string;
  contactPhone?: string;
  officeHours?: string;
  website?: string;
  googleMapsUrl?: string;
  reportedFacultyStaffCount?: number | null;
  coreDepartmentCount?: number | null;
  publishedSeatIntake?: PublishedSeatIntake;
  facilities?: InstitutionFacility[];
  milestones?: InstitutionMilestone[];
  campusImages?: InstitutionCampusImage[];
  faculty?: InstitutionFacultyMember[];
  verification?: VerificationMeta;
  departments?: Department[];
  campusGallery?: GalleryItem[];
  metrics?: InstitutionMetrics;
  isActive?: boolean;
}

export interface Department {
  _id: string;
  institutionId: string;
  name: string;
  shortName?: string;
  slug: string;
  departmentCode?: string;
  regularProgramCode?: string;
  lateralProgramCode?: string;
  programCodeSourceLabel?: string;
  description?: string;
  courseType?: string;
  courseDuration?: number;
  establishedYear?: number | null;
  introducedYear?: number | null;
  intake?: number | null;
  regularIntake?: number | null;
  lateralIntake?: number | null;
  totalIntake?: number | null;
  admissionStatus?: 'ACTIVE' | 'UNCONFIRMED' | 'HISTORICAL';
  admissionStatusNote?: string;
  hodConfirmationStatus?: 'CONFIRMED' | 'NOT_CONFIRMED';
  headOfDepartment?: {
    name?: string;
    designation?: string;
    qualification?: string;
    experience?: string;
    specialization?: string;
    email?: string;
    phone?: string;
    bio?: string;
    photo?: string;
  };
  faculty?: DepartmentFacultyMember[];
  laboratories?: Array<{
    _id?: string;
    name: string;
    tag?: string;
    description?: string;
    equipment?: string[];
  }>;
  historicalAliases?: string[];
  verification?: VerificationMeta;
  publishedAlumniCount?: number;
  isActive?: boolean;
  isAvailableForRegistration?: boolean;
}

export interface ProfessionalExperienceItem {
  _id?: string;
  title: string;
  company: string;
  sector?: string;
  location?: string;
  startYear?: number;
  endYear?: number;
  isCurrent?: boolean;
  description?: string;
}

export interface HigherEducationItem {
  _id?: string;
  degree: string;
  university: string;
  specialization?: string;
  startYear?: number;
  completionYear?: number;
}

export type ApprovalStatus =
  | 'PENDING'
  | 'UNDER_REVIEW'
  | 'CORRECTION_REQUIRED'
  | 'APPROVED'
  | 'REJECTED';

export type VisibilityStatus = 'PUBLISHED' | 'HIDDEN' | 'ARCHIVED';

export interface Alumni {
  _id: string;
  publicId?: string;
  name: string;
  fullName?: string;
  firstName?: string;
  lastName?: string;
  email?: string;
  phone?: string;
  institutionId?: string | Institution | null;
  departmentId?: string | Department | null;
  enrollmentNumber?: string;
  batch: string;
  passoutYear?: number;
  graduationYear?: number;
  department: string;
  branch?: string;
  role: string;
  jobTitle?: string;
  currentDesignation?: string;
  company: string;
  companyName?: string;
  currentCompany?: string;
  employmentType?: string | null;
  employmentSector?: string | null;
  industry?: string;
  displayHeadline?: string;
  location: string;
  currentLocation?: string;
  currentCity?: string;
  state?: string;
  country?: string;
  professionalExperience?: ProfessionalExperienceItem[];
  higherEducation?: HigherEducationItem[];
  linkedin: string;
  linkedinProfile?: string;
  linkedInUrl?: string;
  githubUrl?: string;
  portfolioUrl?: string;
  bio: string;
  biography?: string;
  skills?: string[];
  availableForMentorship?: boolean;
  availableForReferrals?: boolean;
  availableForGuestLecture?: boolean;
  mentorshipTopics?: string[];
  mentorshipPreferences?: {
    availability?: string;
    preferredContactMethod?: string;
    maxActiveRequests?: number;
    isPaused?: boolean;
  };
  allowContactRequests?: boolean;
  isFeatured?: boolean;
  featuredOrder?: number;
  registrationSource?: 'SELF_REGISTERED' | 'BULK_IMPORT' | 'ADMIN_CREATED';
  photo: string;
  photoUrl?: string;
  profilePhoto?: string;
  status: 'pending' | 'approved' | 'rejected';
  approvalStatus?: ApprovalStatus;
  visibilityStatus?: VisibilityStatus;
  rejectionReason?: string;
  correctionReason?: string;
  submittedAt?: string;
  createdAt?: string;
  updatedAt?: string;
}

export type AdminRole = 'SUPER_ADMIN' | 'INSTITUTION_ADMIN' | 'CONTENT_EDITOR';

export interface AdminUser {
  id: string;
  _id?: string;
  username: string;
  email: string;
  role: string;
  normalizedRole?: AdminRole;
  realRole?: AdminRole;
  isPreview?: boolean;
  isPrimaryAdmin?: boolean;
  assignedInstitutionIds?: Array<string | { _id: string; name?: string; shortName?: string; slug?: string }>;
  isActive?: boolean;
  lastLogin?: string;
}

export interface DirectoryFilters {
  institutions: Array<{ _id: string; name: string; shortName: string; slug: string }>;
  departments: Array<{ _id?: string; name: string; slug: string; institutionId?: string }>;
  graduationYears: string[];
  companies?: string[];
  cities?: string[];
  employmentSectors?: string[];
}

export interface PaginatedResponse<T> {
  success: boolean;
  data: T[];
  pagination: {
    total: number;
    page: number;
    limit: number;
    pages: number;
    totalPages?: number;
    hasNextPage?: boolean;
    hasPreviousPage?: boolean;
  };
  filters?: DirectoryFilters;
}

export interface PublicStatsSummary {
  publishedAlumni: number;
  activeInstitutions: number;
  departments: number;
  cities: number;
  employers: number;
  mentors: number | null;
}

export interface ContactEnquiryPayload {
  institutionId?: string;
  name: string;
  email: string;
  phone?: string;
  countryCode?: string;
  category: 'GENERAL' | 'ALUMNI_REGISTRATION' | 'PROFILE_CORRECTION' | 'EVENTS' | 'OTHER';
  subject: string;
  message: string;
  website?: string;
}

export interface SocialLinks {
  facebook?: string;
  twitter?: string;
  linkedin?: string;
  instagram?: string;
  youtube?: string;
}

export interface WebsiteSettingsData {
  hero?: {
    badge?: string;
    headline?: string;
    subheadline?: string;
    primaryCtaText?: string;
    secondaryCtaText?: string;
  };
  registrationConfirmationText?: string;
  sectionVisibility?: {
    showStats?: boolean;
    showInstitutions?: boolean;
    showFeaturedAlumni?: boolean;
    showSuccessStories?: boolean;
    showEvents?: boolean;
    showOpportunities?: boolean;
    showMentorship?: boolean;
    showGallery?: boolean;
    showAnnouncements?: boolean;
  };
  socialLinks: SocialLinks;
}

export interface SuccessStory {
  _id: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  alumniId?: string | Alumni | null;
  alumniName: string;
  alumniBatch?: string;
  institutionId?: string | Institution | null;
  departmentId?: string | Department | null;
  achievementDate: string;
  coverImage?: string;
  approvalStatus: 'PENDING' | 'APPROVED' | 'CORRECTION_REQUIRED' | 'REJECTED';
  publicationStatus: 'DRAFT' | 'PUBLISHED';
  isFeatured?: boolean;
  reviewNote?: string;
  createdAt?: string;
}

export interface JobOpportunity {
  _id: string;
  title: string;
  slug: string;
  company: string;
  opportunityType: string;
  description: string;
  eligibleDepartments?: string[];
  eligibleGraduationYears?: string[];
  requiredExperience?: string;
  location?: string;
  workMode: 'ONSITE' | 'REMOTE' | 'HYBRID';
  salaryRange?: string;
  applicationDeadline: string;
  applicationUrl: string;
  postedByName: string;
  institutionId?: string | Institution | null;
  approvalStatus: 'PENDING' | 'APPROVED' | 'REJECTED' | 'CLOSED';
  reportCount?: number;
  createdAt?: string;
}

export interface AlumniEvent {
  _id: string;
  title: string;
  slug: string;
  description: string;
  institutionId?: string | Institution | null;
  eventType: string;
  startDate: string;
  endDate?: string | null;
  venue?: string;
  onlineMeetingInfo?: string;
  registrationDeadline?: string | null;
  capacity?: number | null;
  registeredCount: number;
  coverImage?: string;
  pastEventGallery?: Array<{ url: string; caption?: string }>;
  registrationStatus: 'OPEN' | 'CLOSED' | 'CANCELLED';
  publicationStatus: 'DRAFT' | 'PUBLISHED';
}

export interface AnnouncementItem {
  _id: string;
  title: string;
  description: string;
  institutionId?: string | Institution | null;
  publishDate: string;
  expiryDate?: string | null;
  priority: 'LOW' | 'NORMAL' | 'HIGH' | 'URGENT';
  attachments?: Array<{ label: string; url: string }>;
  publicationStatus: 'DRAFT' | 'PUBLISHED';
}

export interface GalleryItem {
  _id: string;
  title: string;
  caption?: string;
  category: string;
  imageUrl: string;
  institutionId?: string | Institution | null;
  displayOrder?: number;
  publicationStatus: 'DRAFT' | 'PUBLISHED';
}

export interface MentorProfile extends Alumni {
  activeRequestCount?: number;
  maxActiveRequests?: number;
  hasAvailableCapacity?: boolean;
}

export interface MentorshipRequestItem {
  _id: string;
  mentorAlumniId: string | Alumni;
  institutionId?: string | Institution | null;
  requesterName: string;
  requesterEmail: string;
  requesterPhone?: string;
  requesterType: 'STUDENT' | 'ALUMNI';
  requesterBatch?: string;
  requesterDepartment?: string;
  topic: string;
  message: string;
  status: 'PENDING' | 'ACCEPTED' | 'DECLINED' | 'COMPLETED' | 'CANCELLED' | 'EXPIRED';
  responseNote?: string;
  isReportedAbuse?: boolean;
  abuseReason?: string;
  createdAt?: string;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  message?: string;
  data?: T;
  error?: string;
  details?: Array<{ field: string; message: string }>;
}
