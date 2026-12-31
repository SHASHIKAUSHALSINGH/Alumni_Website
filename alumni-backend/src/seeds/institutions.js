const Institution = require('../models/Institution');
const Department = require('../models/Department');

const SOURCE_VERIFICATION_DATE = '2026-12-30';

const BTEUP_AZAMGARH_URL = 'https://www.bteup.ac.in/WebApp/InstituteSearch.aspx?District=azamgarh';

const SBP_SOURCES = [
  BTEUP_AZAMGARH_URL,
  'https://www.sbpgpazamgarh.in/about',
  'https://www.sbpgpazamgarh.in/principal',
  'https://www.sbpgpazamgarh.in/seat-matrix',
  'https://www.sbpgpazamgarh.in/faculty',
  'https://www.sbpgpazamgarh.in/contact',
  'https://urise.up.gov.in/poly/4411'
];

const BHILIHILI_SOURCES = [
  BTEUP_AZAMGARH_URL,
  'https://www.gpbhilihili.in/about',
  'https://www.gpbhilihili.in/principal',
  'https://www.gpbhilihili.in/seat-matrix',
  'https://www.gpbhilihili.in/faculty',
  'https://www.gpbhilihili.in/contact',
  'https://urise.up.gov.in/poly/Lak76TLi7zn12g135UMzb_uR65mMQlmfgpfp3OK-59M'
];

/**
 * Single verified canonical source of truth for Azamgarh Government Polytechnics
 * and their campus-scoped departments & published faculty listings.
 * Verified on: 30 December 2026.
 *
 * All stable internal identifiers (slugs, legacyKey, historicalAliases) are preserved.
 * Unsupported claims (capacities, book counts, CCTV, lab inventories, fake HODs/bios,
 * unverified opening years, unverified PINs/coordinates) are intentionally omitted.
 */
const DEFAULT_INSTITUTIONS = [
  {
    name: 'Savitri Bai Phule Government Polytechnic, Azamgarh',
    shortName: 'SBP GP Azamgarh',
    slug: 'sbp-azamgarh',
    legacyKey: 'sbp',
    institutionCode: '4411',
    institutionType: 'Government institute',
    heroTagline: 'Government Technical Diploma Education Since 1963',
    establishedYear: 1963,
    description:
      'A government institute under the Department of Technical Education, Government of Uttar Pradesh, affiliated with BTEUP, Lucknow and approved by AICTE, New Delhi. Offers four core three-year diploma programmes.',
    affiliation: 'BTEUP, Lucknow',
    approvalDetails: 'AICTE, New Delhi',
    address: 'Government Polytechnic Campus, Harra Ki Chungi, Azamgarh, Uttar Pradesh, 276001',
    locationLabel: 'Harra Ki Chungi, Azamgarh',
    addressNote: '',
    district: 'Azamgarh',
    state: 'Uttar Pradesh',
    postalCode: '276001',
    contactEmail: 'sbpgpazamgarh@gmail.com',
    contactPhone: '05462-297674',
    officeHours: '',
    website: 'https://www.sbpgpazamgarh.in/',
    googleMapsUrl: '',
    reportedFacultyStaffCount: 40,
    coreDepartmentCount: 4,
    publishedSeatIntake: {
      total: 328,
      regular: 300,
      lateral: 28
    },
    principalDetails: {
      name: 'Mr. Sunil Kumar Sonkar (S. K. Sonkar)',
      title: 'Principal',
      qualification: 'M.Tech.',
      specialization: '',
      email: 'sbpgpazamgarh@gmail.com',
      phone: '05462-297674',
      joining: '',
      experience: '',
      bio: '',
      photo: ''
    },
    facilities: [
      {
        name: 'Library',
        category: 'Academic',
        description:
          'General institutional library supporting diploma coursework and academic study as listed on the official college portal.',
        capacity: ''
      },
      {
        name: 'Laboratories & Workshops',
        category: 'Academic',
        description:
          'Departmental laboratories and practical training workshops supporting the core diploma curriculum.',
        capacity: ''
      },
      {
        name: 'Hostels',
        category: 'Residential',
        description:
          'Student residential hostel facilities as listed on the official college portal. Specific seat capacities are not published here pending official confirmation.',
        capacity: ''
      }
    ],
    milestones: [
      {
        year: '1963',
        title: 'Establishment of Institution',
        description:
          'Established in 1963 as a government polytechnic in Azamgarh under the Department of Technical Education, Government of Uttar Pradesh.'
      }
    ],
    campusImages: [],
    faculty: [],
    verification: {
      sourceUrls: SBP_SOURCES,
      verifiedAt: SOURCE_VERIFICATION_DATE,
      verificationStatus: 'VERIFIED',
      notes: [
        'Regular and lateral codes reflect the published college seat matrix; they are not labeled as JEECUP counselling codes pending separate verification.',
        'URISE lists a one-year PG Diploma in Drone Technology, but its current intake is not confirmed in the college seat matrix. Historical alumni records and slug are preserved without a hardcoded seat count.',
        'URISE also lists inconsistent additional course entries (including CSE); no active programme is added without current official admission evidence.',
        'Individual department opening dates, HODs for Civil and Mechanical (Production), hostel capacities, library book counts, and specific laboratory equipment inventories are omitted pending official verification.'
      ]
    },
    isActive: true,
    departments: [
      {
        name: 'Civil Engineering',
        shortName: 'CE',
        slug: 'civil',
        departmentCode: 'CE',
        regularProgramCode: '322',
        lateralProgramCode: '375',
        programCodeSourceLabel: 'College Seat Matrix',
        description:
          'Three-year diploma programme in Civil Engineering affiliated with BTEUP, Lucknow and approved by AICTE, New Delhi.',
        courseType: 'Diploma',
        courseDuration: 3,
        establishedYear: null,
        introducedYear: null,
        intake: 75,
        regularIntake: 75,
        lateralIntake: 7,
        totalIntake: 82,
        admissionStatus: 'ACTIVE',
        admissionStatusNote: '',
        hodConfirmationStatus: 'NOT_CONFIRMED',
        headOfDepartment: {},
        faculty: [
          { name: 'Nirbhay Pratap Vishwakarma', designation: 'Lecturer', isHod: false },
          { name: 'Randheer Chauhan', designation: 'Lecturer', isHod: false }
        ],
        laboratories: [],
        historicalAliases: [
          'Civil Engineering',
          'Civil',
          'Civil Engg',
          'Civil Engg.',
          'CE',
          'Diploma in Civil Engineering'
        ],
        verification: {
          sourceUrls: [
            'https://www.sbpgpazamgarh.in/seat-matrix',
            'https://www.sbpgpazamgarh.in/faculty'
          ],
          verifiedAt: SOURCE_VERIFICATION_DATE,
          verificationStatus: 'VERIFIED',
          notes: [
            'HOD is not confirmed in the published department listing.',
            'Programme codes 322 (regular) and 375 (lateral) are from the college seat matrix.'
          ]
        },
        isActive: true,
        isAvailableForRegistration: true
      },
      {
        name: 'Electrical Engineering',
        shortName: 'EE',
        slug: 'electrical',
        departmentCode: 'EE',
        regularProgramCode: '328',
        lateralProgramCode: '378',
        programCodeSourceLabel: 'College Seat Matrix',
        description:
          'Three-year diploma programme in Electrical Engineering affiliated with BTEUP, Lucknow and approved by AICTE, New Delhi.',
        courseType: 'Diploma',
        courseDuration: 3,
        establishedYear: null,
        introducedYear: null,
        intake: 75,
        regularIntake: 75,
        lateralIntake: 7,
        totalIntake: 82,
        admissionStatus: 'ACTIVE',
        admissionStatusNote: '',
        hodConfirmationStatus: 'CONFIRMED',
        headOfDepartment: {
          name: 'Sushil Kumar',
          designation: 'HOD',
          qualification: '',
          experience: '',
          specialization: '',
          email: '',
          phone: '',
          bio: '',
          photo: ''
        },
        faculty: [
          { name: 'Sushil Kumar', designation: 'HOD', isHod: true },
          { name: 'Anurag Dwivedi', designation: 'Lecturer', isHod: false },
          { name: 'Manish Kumar', designation: 'Lecturer', isHod: false },
          { name: 'Ashutosh Chaurasia', designation: 'Lecturer', isHod: false },
          { name: 'Ritesh Kumar', designation: 'Lecturer', isHod: false }
        ],
        laboratories: [],
        historicalAliases: [
          'Electrical Engineering',
          'Electrical',
          'Electrical Engg',
          'Electrical Engg.',
          'EE',
          'Diploma in Electrical Engineering'
        ],
        verification: {
          sourceUrls: [
            'https://www.sbpgpazamgarh.in/seat-matrix',
            'https://www.sbpgpazamgarh.in/faculty'
          ],
          verifiedAt: SOURCE_VERIFICATION_DATE,
          verificationStatus: 'VERIFIED',
          notes: ['Programme codes 328 (regular) and 378 (lateral) are from the college seat matrix.']
        },
        isActive: true,
        isAvailableForRegistration: true
      },
      {
        name: 'Electronics Engineering',
        shortName: 'ECE',
        slug: 'electronics',
        departmentCode: 'ECE',
        regularProgramCode: '330',
        lateralProgramCode: '380',
        programCodeSourceLabel: 'College Seat Matrix',
        description:
          'Three-year diploma programme in Electronics Engineering affiliated with BTEUP, Lucknow and approved by AICTE, New Delhi.',
        courseType: 'Diploma',
        courseDuration: 3,
        establishedYear: null,
        introducedYear: null,
        intake: 75,
        regularIntake: 75,
        lateralIntake: 7,
        totalIntake: 82,
        admissionStatus: 'ACTIVE',
        admissionStatusNote: '',
        hodConfirmationStatus: 'CONFIRMED',
        headOfDepartment: {
          name: 'Amrit Prakash',
          designation: 'HOD',
          qualification: '',
          experience: '',
          specialization: '',
          email: '',
          phone: '',
          bio: '',
          photo: ''
        },
        faculty: [
          { name: 'Amrit Prakash', designation: 'HOD', isHod: true },
          { name: 'Akhtar Saleem Ansari', designation: 'Lecturer', isHod: false },
          { name: 'Khushbu Gupta', designation: 'Lecturer', isHod: false },
          { name: 'Santosh Kumar', designation: 'Lecturer', isHod: false },
          { name: 'Preet Kamal Singh', designation: 'Lecturer', isHod: false },
          { name: 'Surya Pratap Singh', designation: 'Lecturer', isHod: false }
        ],
        laboratories: [],
        historicalAliases: [
          'Electronics Engineering',
          'Electronics',
          'Electronics Engg',
          'Electronics Engg.',
          'Electronics & Communication',
          'Electronics and Communication Engineering',
          'EC',
          'ECE',
          'ELX'
        ],
        verification: {
          sourceUrls: [
            'https://www.sbpgpazamgarh.in/seat-matrix',
            'https://www.sbpgpazamgarh.in/faculty'
          ],
          verifiedAt: SOURCE_VERIFICATION_DATE,
          verificationStatus: 'VERIFIED',
          notes: ['Programme codes 330 (regular) and 380 (lateral) are from the college seat matrix.']
        },
        isActive: true,
        isAvailableForRegistration: true
      },
      {
        name: 'Mechanical Engineering (Production)',
        shortName: 'ME',
        slug: 'mechanical',
        departmentCode: 'ME',
        regularProgramCode: '343',
        lateralProgramCode: '386',
        programCodeSourceLabel: 'College Seat Matrix',
        description:
          'Three-year diploma programme in Mechanical Engineering (Production) affiliated with BTEUP, Lucknow and approved by AICTE, New Delhi.',
        courseType: 'Diploma',
        courseDuration: 3,
        establishedYear: null,
        introducedYear: null,
        intake: 75,
        regularIntake: 75,
        lateralIntake: 7,
        totalIntake: 82,
        admissionStatus: 'ACTIVE',
        admissionStatusNote: '',
        hodConfirmationStatus: 'NOT_CONFIRMED',
        headOfDepartment: {},
        faculty: [
          { name: 'Aparna Singh Gaur', designation: 'Lecturer', isHod: false },
          { name: 'Puneet Kumar Pandey', designation: 'Lecturer', isHod: false },
          { name: 'Satish Kumar', designation: 'Lecturer', isHod: false }
        ],
        laboratories: [],
        historicalAliases: [
          'Mechanical Engineering',
          'Mechanical Engineering (Production)',
          'Mechanical (Production)',
          'Mechanical',
          'Mechanical Engg',
          'Mechanical Engg.',
          'ME',
          'ME (Prod)'
        ],
        verification: {
          sourceUrls: [
            'https://www.sbpgpazamgarh.in/seat-matrix',
            'https://www.sbpgpazamgarh.in/faculty'
          ],
          verifiedAt: SOURCE_VERIFICATION_DATE,
          verificationStatus: 'VERIFIED',
          notes: [
            'HOD is not confirmed in the published department listing.',
            'Programme codes 343 (regular) and 386 (lateral) are from the college seat matrix.'
          ]
        },
        isActive: true,
        isAvailableForRegistration: true
      },
      {
        name: 'PG Diploma in Drone Technology',
        shortName: 'PGD Drone Tech',
        slug: 'drone-technology',
        departmentCode: 'PGD-DT',
        regularProgramCode: '',
        lateralProgramCode: '',
        programCodeSourceLabel: '',
        description:
          'One-year PG Diploma in Drone Technology listed on URISE. Current admission intake is not confirmed in the official college seat matrix.',
        courseType: 'PG Diploma',
        courseDuration: 1,
        establishedYear: null,
        introducedYear: null,
        intake: null,
        regularIntake: null,
        lateralIntake: null,
        totalIntake: null,
        admissionStatus: 'UNCONFIRMED',
        admissionStatusNote:
          'Listed on URISE as a one-year PG Diploma, but its current intake is not confirmed by the college seat matrix. Existing alumni records and the programme slug are preserved.',
        hodConfirmationStatus: 'NOT_CONFIRMED',
        headOfDepartment: {},
        faculty: [],
        laboratories: [],
        historicalAliases: [
          'PG Diploma in Drone Technology',
          'Post Graduate Diploma in Drone Technology',
          'Drone Technology',
          'PGD in Drone Technology'
        ],
        verification: {
          sourceUrls: [
            'https://urise.up.gov.in/poly/4411',
            'https://www.sbpgpazamgarh.in/seat-matrix'
          ],
          verifiedAt: SOURCE_VERIFICATION_DATE,
          verificationStatus: 'PARTIAL',
          notes: [
            'Current admission intake is not confirmed in the college seat matrix; no seat count is published.'
          ]
        },
        isActive: true,
        isAvailableForRegistration: true
      }
    ]
  },
  {
    name: 'Government Polytechnic Bhilihili, Azamgarh',
    shortName: 'GP Bhilihili',
    slug: 'gp-bhilihili',
    legacyKey: 'bhilihili',
    institutionCode: '4448',
    institutionType: 'Government institute',
    heroTagline: 'Government Technical Diploma Education Since 2010',
    establishedYear: 2010,
    description:
      'A government institute established in 2010 under the Department of Technical Education, Government of Uttar Pradesh, affiliated with BTEUP, Lucknow and approved by AICTE, New Delhi. Initially operated from Savitri Bai Phule Government Polytechnic, Azamgarh.',
    affiliation: 'BTEUP, Lucknow',
    approvalDetails: 'AICTE, New Delhi',
    address: 'Bhilihili, Tarwa, Lalganj Tehsil, Azamgarh, Uttar Pradesh',
    locationLabel: 'Permanent Campus: Bhilihili, Tarwa, Lalganj Tehsil',
    addressNote:
      'The college About page and URISE identify the permanent campus at Bhilihili, Tarwa, Lalganj Tehsil, Azamgarh. The institute initially operated from Savitri Bai Phule Government Polytechnic, Azamgarh, and its website Contact page still lists Harra Ki Chungi. PIN 276123 and exact map coordinates are unverified.',
    district: 'Azamgarh',
    state: 'Uttar Pradesh',
    postalCode: '',
    contactEmail: 'gpazamgarh.bhilihili@gmail.com',
    contactPhone: '9532950104',
    officeHours: '',
    website: 'https://www.gpbhilihili.in/',
    googleMapsUrl: '',
    reportedFacultyStaffCount: 18,
    coreDepartmentCount: 3,
    publishedSeatIntake: {
      total: 246,
      regular: 225,
      lateral: 21
    },
    principalDetails: {
      name: 'Dr. Shinjini Yadav',
      title: 'Principal',
      qualification: 'B.Tech., M.Tech., Ph.D.',
      specialization: 'Electronics and Communications',
      email: 'gpazamgarh.bhilihili@gmail.com',
      phone: '9532950104',
      joining: '',
      experience: '',
      bio: '',
      photo: ''
    },
    facilities: [
      {
        name: 'Library',
        category: 'Academic',
        description:
          'General institutional library supporting diploma coursework as referenced on the official college portal.',
        capacity: ''
      },
      {
        name: 'Laboratories',
        category: 'Academic',
        description:
          'Departmental technical laboratories supporting the three core diploma programmes.',
        capacity: ''
      },
      {
        name: 'Hostels',
        category: 'Residential',
        description:
          'Student residential hostel facilities as referenced on the official college portal. Specific seat capacities are not published here pending official confirmation.',
        capacity: ''
      }
    ],
    milestones: [
      {
        year: '2010',
        title: 'Establishment with Civil Engineering',
        description:
          'Established in 2010 with the Civil Engineering diploma programme. Initially operated from Savitri Bai Phule Government Polytechnic, Azamgarh.'
      },
      {
        year: '2023',
        title: 'Introduction of Electrical & Electronics Engineering',
        description:
          'Introduced Electrical Engineering and Electronics Engineering diploma programmes, bringing published intake to 246 seats across three core departments.'
      }
    ],
    campusImages: [],
    faculty: [],
    verification: {
      sourceUrls: BHILIHILI_SOURCES,
      verifiedAt: SOURCE_VERIFICATION_DATE,
      verificationStatus: 'VERIFIED',
      notes: [
        'Discrepancy flagged: the college Contact page still lists Harra Ki Chungi, whereas the About page and URISE identify the permanent campus at Bhilihili, Tarwa, Lalganj Tehsil, Azamgarh.',
        'PIN code 276123 and exact map coordinates are unverified and intentionally omitted.',
        'Principal appointment year (2021) and tenure (16+ years) are unverified and intentionally omitted.',
        'Mechanical Engineering is not listed for this campus.',
        'Regular and lateral codes reflect the published college seat matrix; they are not labeled as JEECUP counselling codes pending separate verification.'
      ]
    },
    isActive: true,
    departments: [
      {
        name: 'Civil Engineering',
        shortName: 'CE',
        slug: 'civil',
        departmentCode: 'CE',
        regularProgramCode: '322',
        lateralProgramCode: '375',
        programCodeSourceLabel: 'College Seat Matrix',
        description:
          'Original three-year diploma programme in Civil Engineering affiliated with BTEUP, Lucknow and approved by AICTE, New Delhi.',
        courseType: 'Diploma',
        courseDuration: 3,
        establishedYear: 2010,
        introducedYear: 2010,
        intake: 75,
        regularIntake: 75,
        lateralIntake: 7,
        totalIntake: 82,
        admissionStatus: 'ACTIVE',
        admissionStatusNote: 'Original programme established with the institution in 2010.',
        hodConfirmationStatus: 'NOT_CONFIRMED',
        headOfDepartment: {},
        faculty: [
          { name: 'Yashwant Kumar', designation: 'Lecturer', isHod: false },
          { name: 'Ajeet Kumar Sonkar', designation: 'Lecturer', isHod: false },
          { name: 'Rajnish Kumar Mishra', designation: 'Lecturer', isHod: false }
        ],
        laboratories: [],
        historicalAliases: [
          'Civil Engineering',
          'Civil',
          'Civil Engg',
          'Civil Engg.',
          'CE',
          'Diploma in Civil Engineering'
        ],
        verification: {
          sourceUrls: [
            'https://www.gpbhilihili.in/seat-matrix',
            'https://www.gpbhilihili.in/faculty'
          ],
          verifiedAt: SOURCE_VERIFICATION_DATE,
          verificationStatus: 'VERIFIED',
          notes: [
            'HOD is not confirmed in the published department listing.',
            'Programme codes 322 (regular) and 375 (lateral) are from the college seat matrix.'
          ]
        },
        isActive: true,
        isAvailableForRegistration: true
      },
      {
        name: 'Electrical Engineering',
        shortName: 'EE',
        slug: 'electrical',
        departmentCode: 'EE',
        regularProgramCode: '328',
        lateralProgramCode: '378',
        programCodeSourceLabel: 'College Seat Matrix',
        description:
          'Three-year diploma programme in Electrical Engineering introduced in 2023, affiliated with BTEUP, Lucknow and approved by AICTE, New Delhi.',
        courseType: 'Diploma',
        courseDuration: 3,
        establishedYear: 2023,
        introducedYear: 2023,
        intake: 75,
        regularIntake: 75,
        lateralIntake: 7,
        totalIntake: 82,
        admissionStatus: 'ACTIVE',
        admissionStatusNote: 'Introduced in 2023.',
        hodConfirmationStatus: 'NOT_CONFIRMED',
        headOfDepartment: {},
        faculty: [
          { name: 'Arun Kumar Gautam', designation: 'Lecturer', isHod: false },
          { name: 'Shivam Singh', designation: 'Lecturer', isHod: false }
        ],
        laboratories: [],
        historicalAliases: [
          'Electrical Engineering',
          'Electrical',
          'Electrical Engg',
          'Electrical Engg.',
          'EE',
          'Diploma in Electrical Engineering'
        ],
        verification: {
          sourceUrls: [
            'https://www.gpbhilihili.in/seat-matrix',
            'https://www.gpbhilihili.in/faculty'
          ],
          verifiedAt: SOURCE_VERIFICATION_DATE,
          verificationStatus: 'VERIFIED',
          notes: [
            'HOD is not confirmed in the published department listing.',
            'Programme codes 328 (regular) and 378 (lateral) are from the college seat matrix.'
          ]
        },
        isActive: true,
        isAvailableForRegistration: true
      },
      {
        name: 'Electronics Engineering',
        shortName: 'ECE',
        slug: 'electronics',
        departmentCode: 'ECE',
        regularProgramCode: '330',
        lateralProgramCode: '380',
        programCodeSourceLabel: 'College Seat Matrix',
        description:
          'Three-year diploma programme in Electronics Engineering introduced in 2023, affiliated with BTEUP, Lucknow and approved by AICTE, New Delhi.',
        courseType: 'Diploma',
        courseDuration: 3,
        establishedYear: 2023,
        introducedYear: 2023,
        intake: 75,
        regularIntake: 75,
        lateralIntake: 7,
        totalIntake: 82,
        admissionStatus: 'ACTIVE',
        admissionStatusNote: 'Introduced in 2023.',
        hodConfirmationStatus: 'CONFIRMED',
        headOfDepartment: {
          name: 'Dr. Shinjini Yadav',
          designation: 'HOD and Principal',
          qualification: 'B.Tech., M.Tech., Ph.D.',
          experience: '',
          specialization: 'Electronics and Communications',
          email: '',
          phone: '',
          bio: '',
          photo: ''
        },
        faculty: [
          {
            name: 'Dr. Shinjini Yadav',
            designation: 'HOD and Principal',
            isHod: true,
            qualification: 'B.Tech., M.Tech., Ph.D.',
            specialization: 'Electronics and Communications'
          }
        ],
        laboratories: [],
        historicalAliases: [
          'Electronics Engineering',
          'Electronics',
          'Electronics Engg',
          'Electronics Engg.',
          'Electronics & Communication',
          'Electronics and Communication Engineering',
          'EC',
          'ECE',
          'ELX'
        ],
        verification: {
          sourceUrls: [
            'https://www.gpbhilihili.in/seat-matrix',
            'https://www.gpbhilihili.in/faculty',
            'https://www.gpbhilihili.in/principal'
          ],
          verifiedAt: SOURCE_VERIFICATION_DATE,
          verificationStatus: 'VERIFIED',
          notes: ['Programme codes 330 (regular) and 380 (lateral) are from the college seat matrix.']
        },
        isActive: true,
        isAvailableForRegistration: true
      }
    ]
  }
];

/**
 * Resolves a raw department string to a canonical department slug if matched by name or alias.
 */
const normalizeAliasKey = (str) =>
  String(str || '')
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ');

const seedInstitutions = async () => {
  const results = [];

  for (const instDef of DEFAULT_INSTITUTIONS) {
    const { departments, ...instFields } = instDef;

    const institution = await Institution.findOneAndUpdate(
      { slug: instFields.slug },
      { $setOnInsert: instFields },
      { upsert: true, new: true, runValidators: true }
    );

    const seededDepartments = [];
    for (const deptDef of departments) {
      const dept = await Department.findOneAndUpdate(
        { institutionId: institution._id, slug: deptDef.slug },
        {
          $setOnInsert: {
            ...deptDef,
            institutionId: institution._id
          }
        },
        { upsert: true, new: true, runValidators: true }
      );
      seededDepartments.push(dept);
    }

    results.push({ institution, departments: seededDepartments });
  }

  return results;
};

module.exports = {
  SOURCE_VERIFICATION_DATE,
  DEFAULT_INSTITUTIONS,
  normalizeAliasKey,
  seedInstitutions
};
