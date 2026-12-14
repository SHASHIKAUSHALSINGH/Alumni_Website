const Institution = require('../models/Institution');
const Department = require('../models/Department');

/**
 * Official institution definitions sourced strictly from existing verified
 * InstitutionPage.tsx metadata (no fabricated contact or office-hour values).
 */
const DEFAULT_INSTITUTIONS = [
  {
    name: 'Savitri Bai Phule Government Polytechnic, Azamgarh',
    shortName: 'SBP GP Azamgarh',
    slug: 'sbp-azamgarh',
    legacyKey: 'sbp',
    institutionCode: 'BTEUP-4402',
    establishedYear: 1963,
    description:
      'A government technical institution under the Department of Technical Education, Government of Uttar Pradesh, providing diploma-level technical education in engineering disciplines since 1963.',
    address: 'Government Polytechnic Campus, Harra Ki Chungi, Azamgarh, Uttar Pradesh – 276001',
    district: 'Azamgarh',
    state: 'Uttar Pradesh',
    postalCode: '276001',
    contactEmail: 'sbpgpazamgarh@gmail.com',
    contactPhone: '05462-297674',
    officeHours: '',
    website: 'http://www.sbpgpazamgarh.in',
    googleMapsUrl: '',
    isActive: true,
    departments: [
      {
        name: 'Civil Engineering',
        shortName: 'CE',
        slug: 'civil',
        departmentCode: 'CE',
        courseType: 'Diploma',
        courseDuration: 3,
        establishedYear: 1963,
        intake: 75,
        historicalAliases: [
          'Civil Engineering',
          'Civil',
          'Civil Engg',
          'Civil Engg.',
          'CE',
          'Diploma in Civil Engineering'
        ],
        isActive: true,
        isAvailableForRegistration: true
      },
      {
        name: 'Electrical Engineering',
        shortName: 'EE',
        slug: 'electrical',
        departmentCode: 'EE',
        courseType: 'Diploma',
        courseDuration: 3,
        establishedYear: 1963,
        intake: 75,
        historicalAliases: [
          'Electrical Engineering',
          'Electrical',
          'Electrical Engg',
          'Electrical Engg.',
          'EE',
          'Diploma in Electrical Engineering'
        ],
        isActive: true,
        isAvailableForRegistration: true
      },
      {
        name: 'Electronics Engineering',
        shortName: 'ECE',
        slug: 'electronics',
        departmentCode: 'ECE',
        courseType: 'Diploma',
        courseDuration: 3,
        establishedYear: 1985,
        intake: 75,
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
        isActive: true,
        isAvailableForRegistration: true
      },
      {
        name: 'Mechanical Engineering',
        shortName: 'ME',
        slug: 'mechanical',
        departmentCode: 'ME',
        courseType: 'Diploma',
        courseDuration: 3,
        establishedYear: 1963,
        intake: 75,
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
        isActive: true,
        isAvailableForRegistration: true
      },
      {
        name: 'PG Diploma in Drone Technology',
        shortName: 'PGD Drone Tech',
        slug: 'drone-technology',
        departmentCode: 'PGD-DT',
        courseType: 'PG Diploma',
        courseDuration: 1,
        historicalAliases: [
          'PG Diploma in Drone Technology',
          'Post Graduate Diploma in Drone Technology',
          'Drone Technology',
          'PGD in Drone Technology'
        ],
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
    institutionCode: 'BTEUP-4911',
    establishedYear: 2010,
    description:
      'A government technical institution established in 2010 by the Department of Technical Education, Government of Uttar Pradesh at Bhilihili, Tarwa, Lalganj, Azamgarh.',
    address: 'Government Polytechnic Bhilihili, Tarwa, Lalganj, Azamgarh – 276123',
    district: 'Azamgarh',
    state: 'Uttar Pradesh',
    postalCode: '276123',
    contactEmail: 'gpazamgarh.bhilihili@gmail.com',
    contactPhone: '+91-9532950104',
    officeHours: '',
    website: 'http://www.gpbhilihili.in',
    googleMapsUrl: '',
    isActive: true,
    departments: [
      {
        name: 'Civil Engineering',
        shortName: 'CE',
        slug: 'civil',
        departmentCode: 'CE',
        courseType: 'Diploma',
        courseDuration: 3,
        establishedYear: 2010,
        intake: 75,
        historicalAliases: [
          'Civil Engineering',
          'Civil',
          'Civil Engg',
          'Civil Engg.',
          'CE',
          'Diploma in Civil Engineering'
        ],
        isActive: true,
        isAvailableForRegistration: true
      },
      {
        name: 'Electrical Engineering',
        shortName: 'EE',
        slug: 'electrical',
        departmentCode: 'EE',
        courseType: 'Diploma',
        courseDuration: 3,
        establishedYear: 2023,
        intake: 75,
        historicalAliases: [
          'Electrical Engineering',
          'Electrical',
          'Electrical Engg',
          'Electrical Engg.',
          'EE',
          'Diploma in Electrical Engineering'
        ],
        isActive: true,
        isAvailableForRegistration: true
      },
      {
        name: 'Electronics Engineering',
        shortName: 'ECE',
        slug: 'electronics',
        departmentCode: 'ECE',
        courseType: 'Diploma',
        courseDuration: 3,
        establishedYear: 2023,
        intake: 75,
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
  DEFAULT_INSTITUTIONS,
  normalizeAliasKey,
  seedInstitutions
};
